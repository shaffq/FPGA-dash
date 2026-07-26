"""Persistent DHCP packet capture and discovered-device storage."""

import socket
import threading
from ipaddress import IPv4Network, ip_address, ip_network

from scapy.all import BOOTP, DHCP, Ether, IP, UDP, conf, sniff


UNKNOWN_HOSTNAME = "unknown"
UNKNOWN_VENDOR = "Unknown"
UNASSIGNED_IP = "0.0.0.0"
INVALID_MACS = {"00:00:00:00:00:00", "ff:ff:ff:ff:ff:ff"}


def _normalize_mac(value: str) -> str:
    return value.replace("-", ":").lower()


class DhcpDeviceStore:
    """Synchronize DHCP discoveries shared by capture and API threads."""

    def __init__(self) -> None:
        self._devices: dict[str, dict[str, str]] = {}
        self._lock = threading.Lock()

    def update(
        self,
        mac: str,
        hostname: str | None,
        client_ip: str | None,
        vendor: str | None,
    ) -> dict[str, str]:
        normalized_mac = _normalize_mac(mac)
        with self._lock:
            existing = self._devices.get(normalized_mac, {})
            device = {
                "hostname": hostname or existing.get("hostname", UNKNOWN_HOSTNAME),
                "ip": client_ip or existing.get("ip", UNASSIGNED_IP),
                "mac": normalized_mac,
                "type": "FPGA",
                "vendor": vendor or existing.get("vendor", UNKNOWN_VENDOR),
                "status": "pending",
            }
            self._devices[normalized_mac] = device
            return device.copy()

    def find_mac(self, target_ip: str) -> str | None:
        with self._lock:
            for device in self._devices.values():
                if device["ip"] == target_ip:
                    return device["mac"]
        return None

    def snapshot(self) -> list[dict[str, str]]:
        with self._lock:
            return [device.copy() for device in self._devices.values()]

    def clear(self) -> None:
        with self._lock:
            self._devices.clear()


dhcp_devices = DhcpDeviceStore()


def _dhcp_text(value: object) -> str:
    if isinstance(value, bytes):
        return value.decode("utf-8", errors="ignore").strip("\x00")
    return str(value)


def _dhcp_ipv4_text(value: object) -> str:
    if isinstance(value, bytes) and len(value) == 4:
        return socket.inet_ntoa(value)
    return _dhcp_text(value)


def _client_mac(packet) -> str | None:
    if packet.haslayer(BOOTP) and packet[BOOTP].chaddr:
        raw_mac = bytes(packet[BOOTP].chaddr)[:6]
        if len(raw_mac) == 6:
            mac = ":".join(f"{part:02x}" for part in raw_mac)
            if mac not in INVALID_MACS:
                return mac

    if packet.haslayer(Ether):
        mac = _normalize_mac(str(packet[Ether].src))
        if mac not in INVALID_MACS:
            return mac
    return None


def _valid_client_ip(
    candidates: list[object],
    network: IPv4Network | None,
) -> str | None:
    for candidate in candidates:
        if candidate is None:
            continue
        try:
            parsed = ip_address(_dhcp_ipv4_text(candidate))
        except ValueError:
            continue
        if parsed.version != 4 or parsed.is_unspecified or parsed.is_multicast:
            continue
        if network is not None and (
            parsed not in network
            or parsed == network.network_address
            or parsed == network.broadcast_address
        ):
            continue
        return str(parsed)
    return None


def parse_dhcp_packet(
    packet,
    network: IPv4Network | None = None,
) -> dict[str, str] | None:
    """Extract a DHCP client and update its most recent lease information."""
    if not packet.haslayer(DHCP):
        return None

    mac = _client_mac(packet)
    if mac is None:
        return None

    hostname = None
    requested_ip = None
    vendor = None
    for option in packet[DHCP].options:
        if not isinstance(option, tuple) or len(option) < 2:
            continue
        name, value = option[0], option[1]
        if name in ("hostname", 12):
            hostname = _dhcp_text(value) or None
        elif name in ("requested_addr", 50):
            requested_ip = value
        elif name in ("vendor_class_id", 60):
            vendor = _dhcp_text(value) or None

    bootp = packet[BOOTP] if packet.haslayer(BOOTP) else None
    possible_ips: list[object] = [requested_ip]
    if bootp is not None:
        possible_ips.extend((bootp.yiaddr, bootp.ciaddr))
    if packet.haslayer(IP) and (
        not packet.haslayer(UDP) or packet[UDP].sport != 67
    ):
        possible_ips.append(packet[IP].src)

    return dhcp_devices.update(
        mac=mac,
        hostname=hostname,
        client_ip=_valid_client_ip(possible_ips, network),
        vendor=vendor,
    )


def _interface_ipv4_addresses(interface) -> set:
    addresses = set()
    interface_ips = getattr(interface, "ips", {})
    if hasattr(interface_ips, "get"):
        addresses.update(str(value) for value in interface_ips.get(4, []))
    interface_ip = str(getattr(interface, "ip", ""))
    if interface_ip:
        addresses.add(interface_ip)
    return addresses


def get_dhcp_capture_interface(
    network: IPv4Network,
    preferred_ip: str | None = None,
):
    """Find the capture interface that owns the selected local IPv4 address."""
    candidates = []
    for interface in conf.ifaces.values():
        interface_addresses = _interface_ipv4_addresses(interface)
        addresses_in_network = []
        for value in interface_addresses:
            try:
                parsed = ip_address(value)
            except ValueError:
                continue
            if (
                parsed.version == 4
                and parsed in network
                and not parsed.is_loopback
            ):
                addresses_in_network.append(str(parsed))
        if not addresses_in_network:
            continue
        candidates.append(
            (
                0 if preferred_ip in addresses_in_network else 1,
                str(getattr(interface, "name", interface)).lower(),
                interface,
            )
        )

    if candidates:
        selected = min(candidates, key=lambda candidate: candidate[:2])
        if preferred_ip is None or selected[0] == 0:
            return selected[2]

    if preferred_ip is not None:
        raise RuntimeError(
            f"The adapter with local address {preferred_ip} is not available "
            f"for packet capture on {network}."
        )
    raise RuntimeError(f"No active network adapter has an IPv4 address in {network}.")


class DhcpMonitor:
    """Continuously capture DHCP traffic until explicitly closed."""

    def __init__(
        self,
        network_text: str | None = None,
        interface_ip: str | None = None,
    ) -> None:
        self.network = ip_network(network_text, strict=False) if network_text else None
        self.network_text = str(self.network) if self.network is not None else None
        self.interface_ip = interface_ip
        self.interface = (
            get_dhcp_capture_interface(self.network, interface_ip)
            if self.network is not None
            else conf.iface
        )
        self.interface_name = getattr(self.interface, "name", str(self.interface))
        self.error: str | None = None
        self._stopped = threading.Event()
        self._paused = threading.Event()

        # Open synchronously so capture-driver and permission errors reach the API.
        self._capture_socket = conf.L2listen(iface=self.interface)
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()

    @property
    def running(self) -> bool:
        return (
            self._thread.is_alive()
            and not self._stopped.is_set()
            and self.error is None
        )

    @property
    def listening(self) -> bool:
        return self.running and not self._paused.is_set()

    @property
    def paused(self) -> bool:
        return self.running and self._paused.is_set()

    @property
    def state(self) -> str:
        if self.paused:
            return "paused"
        if self.listening:
            return "active"
        return "stopped"

    def _handle_packet(self, packet) -> None:
        if not self._paused.is_set():
            parse_dhcp_packet(packet, self.network)

    def _run(self) -> None:
        try:
            sniff(
                opened_socket=self._capture_socket,
                prn=self._handle_packet,
                store=False,
                stop_filter=lambda _: self._stopped.is_set(),
            )
        except Exception as error:
            if not self._stopped.is_set():
                self.error = str(error)

    def pause(self) -> None:
        if not self.running:
            raise RuntimeError("The DHCP listener is not running.")
        self._paused.set()

    def resume(self) -> None:
        if not self.running:
            raise RuntimeError("The DHCP listener is not running.")
        self._paused.clear()

    def close(self) -> None:
        self._stopped.set()
        try:
            self._capture_socket.close()
        except Exception:
            pass
        self._thread.join(timeout=1)


class DhcpService:
    """Own the single persistent DHCP monitor used by the application."""

    def __init__(self) -> None:
        self._monitor: DhcpMonitor | None = None
        self._lock = threading.Lock()

    def start(
        self,
        network_text: str | None,
        restart: bool = False,
        interface_ip: str | None = None,
    ) -> DhcpMonitor:
        with self._lock:
            current = self._monitor
            if (
                current is not None
                and current.running
                and current.network_text == network_text
                and current.interface_ip == interface_ip
                and not restart
            ):
                return current

            if current is not None:
                current.close()
            self._monitor = None
            dhcp_devices.clear()

            monitor = DhcpMonitor(network_text, interface_ip)
            self._monitor = monitor
            return monitor

    def pause(self) -> dict[str, object]:
        with self._lock:
            if self._monitor is None:
                raise RuntimeError("Start the DHCP listener before pausing it.")
            self._monitor.pause()
            return self._status_for(self._monitor)

    def resume(self) -> dict[str, object]:
        with self._lock:
            if self._monitor is None:
                raise RuntimeError("Start the DHCP listener before resuming it.")
            self._monitor.resume()
            return self._status_for(self._monitor)

    def stop(self) -> dict[str, object]:
        with self._lock:
            monitor = self._monitor
            self._monitor = None
        if monitor is not None:
            monitor.close()
        return self._status_for(None)

    @staticmethod
    def _status_for(monitor: DhcpMonitor | None) -> dict[str, object]:
        state = monitor.state if monitor is not None else "stopped"
        return {
            "state": state,
            "listening": state == "active",
            "paused": state == "paused",
            "interface": monitor.interface_name if monitor is not None else None,
            "interface_ip": monitor.interface_ip if monitor is not None else None,
            "network": monitor.network_text if monitor is not None else None,
            "error": monitor.error if monitor is not None else None,
        }

    def status(self) -> dict[str, object]:
        with self._lock:
            return self._status_for(self._monitor)

    def close(self) -> None:
        with self._lock:
            monitor = self._monitor
            self._monitor = None
        if monitor is not None:
            monitor.close()


dhcp_service = DhcpService()


def dhcp_error_detail(error: str) -> str:
    lowered = error.lower()
    capture_driver_errors = (
        "winpcap",
        "npcap",
        "libpcap",
        "cannot set filter",
    )
    if any(marker in lowered for marker in capture_driver_errors):
        return (
            "Packet capture is unavailable. Install Npcap on Windows (or "
            "libpcap on Linux), restart the backend, and try again. If packet "
            "capture is restricted to administrators, run the backend with "
            "the required privileges."
        )
    return error
