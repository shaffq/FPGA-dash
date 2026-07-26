"""UART terminal endpoints."""

import serial
from fastapi import APIRouter, HTTPException, Query
from serial.tools import list_ports

from schemas import UartSendRequest, UartSessionRequest
from session_registry import SessionRegistry
from transports import UartMonitor


router = APIRouter(prefix="/api/uart")
uart_sessions = SessionRegistry[UartMonitor]()


def _uart_session(session_id: str) -> UartMonitor:
    monitor = uart_sessions.get(session_id)
    if monitor is None:
        raise HTTPException(
            status_code=404,
            detail="UART session not found or already closed.",
        )
    return monitor


@router.get("/ports")
def get_uart_ports():
    """List serial ports available to the backend computer."""
    return {
        "ports": [
            {
                "device": port.device,
                "description": port.description or port.device,
                "manufacturer": port.manufacturer,
                "vid": port.vid,
                "pid": port.pid,
            }
            for port in sorted(
                list_ports.comports(),
                key=lambda item: item.device,
            )
        ]
    }


@router.post("/session")
def create_uart_session(request: UartSessionRequest):
    """Open a serial port using the common Tera Term 8-N-1 settings."""
    port = request.port.strip()
    if not port:
        raise HTTPException(status_code=400, detail="Select a serial port.")
    if "://" in port and port != "loop://":
        raise HTTPException(
            status_code=400,
            detail="Remote serial URLs are not allowed.",
        )
    if not 50 <= request.baudrate <= 4_000_000:
        raise HTTPException(
            status_code=400,
            detail="Baud rate must be between 50 and 4,000,000.",
        )

    try:
        monitor = UartMonitor(port, request.baudrate)
    except (OSError, ValueError, serial.SerialException) as error:
        raise HTTPException(
            status_code=409,
            detail=f"Could not open {port}: {error}",
        ) from error

    return {
        "session_id": uart_sessions.add(monitor),
        "port": monitor.port,
        "baudrate": monitor.baudrate,
        "settings": "8-N-1",
    }


@router.post("/send")
def send_uart_data(request: UartSendRequest):
    """Write UTF-8 terminal data to an open serial session."""
    try:
        event = _uart_session(request.session_id).send(request.data)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except (OSError, serial.SerialException) as error:
        raise HTTPException(
            status_code=409,
            detail=f"UART write failed: {error}",
        ) from error
    return {"event": event}


@router.get("/events/{session_id}")
def get_uart_events(
    session_id: str,
    after: int = Query(default=0, ge=0),
):
    """Return UART events recorded after a sequence number."""
    monitor = _uart_session(session_id)
    return {
        "events": monitor.events_after(after),
        "connected": monitor.connected,
    }


@router.delete("/session/{session_id}")
def close_uart_session(session_id: str):
    """Close a serial port and release it for other applications."""
    monitor = uart_sessions.pop(session_id)
    if monitor is not None:
        monitor.close()
    return {"closed": monitor is not None}
