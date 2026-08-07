"""Stateful network and serial monitors used by the API routes."""

import socket
import threading
from datetime import datetime

import serial


MAX_UDP_PAYLOAD_BYTES = 1024
MAX_TCP_PAYLOAD_BYTES = 4096
MAX_UART_WRITE_BYTES = 4096
MAX_UDP_PACKETS = 1000
MAX_TCP_SEGMENTS = 1000
MAX_UART_EVENTS = 2000


def _event_time() -> str:
    return datetime.now().strftime("%H:%M:%S.%f")[:-3]


class UdpMonitor:
    """Own one UDP socket so replies return to the port used for sending."""

    def __init__(self, target_ip: str, target_port: int) -> None:
        self.target_ip = target_ip
        self.target_port = target_port
        self.socket = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            self.socket.bind(("0.0.0.0", 0))
            # Connecting a UDP socket selects the source adapter and restricts
            # received datagrams to the selected FPGA peer.
            self.socket.connect((target_ip, target_port))
        except OSError:
            self.socket.close()
            raise

        self.local_ip, self.local_port = self.socket.getsockname()
        self.socket.settimeout(0.25)
        self._packets: list[dict] = []
        self._sequence = 0
        self._lock = threading.Lock()
        self._stopped = threading.Event()
        self._receiver = threading.Thread(target=self._receive, daemon=True)
        self._receiver.start()

    def _record(
        self,
        direction: str,
        source: str,
        destination: str,
        data: bytes,
    ) -> dict:
        with self._lock:
            self._sequence += 1
            packet = {
                "sequence": self._sequence,
                "time": _event_time(),
                "direction": direction,
                "source": source,
                "destination": destination,
                # Packet accounting includes the eight-byte UDP header.
                "size": len(data) + 8,
                "payload": data.decode("utf-8", errors="replace"),
            }
            self._packets.append(packet)
            if len(self._packets) > MAX_UDP_PACKETS:
                del self._packets[:-MAX_UDP_PACKETS]
            return packet.copy()

    def _receive(self) -> None:
        while not self._stopped.is_set():
            try:
                data, address = self.socket.recvfrom(65535)
                self._record(
                    "in",
                    f"{address[0]}:{address[1]}",
                    f"{self.local_ip}:{self.local_port}",
                    data,
                )
            except socket.timeout:
                continue
            except OSError:
                break

    def send(self, message: str, target_port: int | None = None) -> dict:
        data = message.encode("utf-8")
        if not message.strip():
            raise ValueError("Payload cannot be empty.")
        if len(data) > MAX_UDP_PAYLOAD_BYTES:
            raise ValueError(f"Payload exceeds {MAX_UDP_PAYLOAD_BYTES:,} bytes.")

        destination_port = target_port if target_port is not None else self.target_port
        if destination_port != self.target_port:
            self.socket.connect((self.target_ip, destination_port))
            self.target_port = destination_port
            self.local_ip, self.local_port = self.socket.getsockname()

        self.socket.send(data)
        return self._record(
            "out",
            f"{self.local_ip}:{self.local_port}",
            f"{self.target_ip}:{destination_port}",
            data,
        )

    def packets_after(self, sequence: int) -> list[dict]:
        with self._lock:
            return [
                packet.copy()
                for packet in self._packets
                if packet["sequence"] > sequence
            ]

    def close(self) -> None:
        self._stopped.set()
        self.socket.close()
        self._receiver.join(timeout=0.5)


class TcpMonitor:
    """Own one connected TCP socket and record bidirectional stream chunks."""

    def __init__(self, target_ip: str, target_port: int) -> None:
        self.target_ip = target_ip
        self.target_port = target_port
        self.socket = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        try:
            self.socket.settimeout(3)
            self.socket.connect((target_ip, target_port))
        except OSError:
            self.socket.close()
            raise

        self.local_ip, self.local_port = self.socket.getsockname()
        self.socket.settimeout(0.25)
        self._segments: list[dict] = []
        self._sequence = 0
        self._lock = threading.Lock()
        self._send_lock = threading.Lock()
        self._stopped = threading.Event()
        self._connected = True
        self._receiver = threading.Thread(target=self._receive, daemon=True)
        self._receiver.start()

    @property
    def connected(self) -> bool:
        with self._lock:
            return self._connected and not self._stopped.is_set()

    def _record(
        self,
        direction: str,
        source: str,
        destination: str,
        data: bytes,
    ) -> dict:
        with self._lock:
            self._sequence += 1
            segment = {
                "sequence": self._sequence,
                "time": _event_time(),
                "direction": direction,
                "source": source,
                "destination": destination,
                # Display the payload plus the minimum IPv4 TCP header size.
                "size": len(data) + 20,
                "payload": data.decode("utf-8", errors="replace"),
            }
            self._segments.append(segment)
            if len(self._segments) > MAX_TCP_SEGMENTS:
                del self._segments[:-MAX_TCP_SEGMENTS]
            return segment.copy()

    def _receive(self) -> None:
        while not self._stopped.is_set():
            try:
                data = self.socket.recv(65535)
                if not data:
                    with self._lock:
                        self._connected = False
                    break
                self._record(
                    "in",
                    f"{self.target_ip}:{self.target_port}",
                    f"{self.local_ip}:{self.local_port}",
                    data,
                )
            except socket.timeout:
                continue
            except OSError:
                with self._lock:
                    self._connected = False
                break

    def send(self, message: str) -> dict:
        data = message.encode("utf-8")
        if not message.strip():
            raise ValueError("Payload cannot be empty.")
        if len(data) > MAX_TCP_PAYLOAD_BYTES:
            raise ValueError(f"Payload exceeds {MAX_TCP_PAYLOAD_BYTES:,} bytes.")
        if not self.connected:
            raise ConnectionError("TCP connection is closed.")

        with self._send_lock:
            self.socket.sendall(data)
        return self._record(
            "out",
            f"{self.local_ip}:{self.local_port}",
            f"{self.target_ip}:{self.target_port}",
            data,
        )

    def segments_after(self, sequence: int) -> list[dict]:
        with self._lock:
            return [
                segment.copy()
                for segment in self._segments
                if segment["sequence"] > sequence
            ]

    def close(self) -> None:
        self._stopped.set()
        with self._lock:
            self._connected = False
        try:
            self.socket.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass
        self.socket.close()
        self._receiver.join(timeout=0.5)


class UartMonitor:
    """Own a serial port and record bidirectional UART traffic."""

    def __init__(self, port: str, baudrate: int) -> None:
        self.port = port
        self.baudrate = baudrate
        self.serial = serial.serial_for_url(
            port,
            baudrate=baudrate,
            bytesize=serial.EIGHTBITS,
            parity=serial.PARITY_NONE,
            stopbits=serial.STOPBITS_ONE,
            timeout=0.1,
            write_timeout=1,
        )
        self._events: list[dict] = []
        self._sequence = 0
        self._lock = threading.Lock()
        self._write_lock = threading.Lock()
        self._stopped = threading.Event()
        self._reader = threading.Thread(target=self._read, daemon=True)
        self._reader.start()

    @property
    def connected(self) -> bool:
        return self.serial.is_open and not self._stopped.is_set()

    def _record(self, direction: str, data: bytes) -> dict:
        with self._lock:
            self._sequence += 1
            event = {
                "sequence": self._sequence,
                "time": _event_time(),
                "direction": direction,
                "data": data.decode("utf-8", errors="replace"),
                "size": len(data),
            }
            self._events.append(event)
            if len(self._events) > MAX_UART_EVENTS:
                del self._events[:-MAX_UART_EVENTS]
            return event.copy()

    def _read(self) -> None:
        while not self._stopped.is_set():
            try:
                waiting = self.serial.in_waiting
                data = self.serial.read(min(max(waiting, 1), 4096))
                if data:
                    self._record("in", data)
            except (OSError, serial.SerialException) as error:
                if not self._stopped.is_set():
                    self._record("error", str(error).encode("utf-8", errors="replace"))
                self._stopped.set()

    def send(self, text: str) -> dict:
        data = text.encode("utf-8")
        if not data:
            raise ValueError("UART data cannot be empty.")
        if len(data) > MAX_UART_WRITE_BYTES:
            raise ValueError(f"UART data exceeds {MAX_UART_WRITE_BYTES:,} bytes.")
        if not self.connected:
            raise serial.SerialException("UART port is closed.")

        with self._write_lock:
            written = self.serial.write(data)
            self.serial.flush()
        return self._record("out", data[:written])

    def events_after(self, sequence: int) -> list[dict]:
        with self._lock:
            return [
                event.copy()
                for event in self._events
                if event["sequence"] > sequence
            ]

    def close(self) -> None:
        self._stopped.set()
        if self.serial.is_open:
            self.serial.close()
        self._reader.join(timeout=0.5)
