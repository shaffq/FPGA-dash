"""TCP monitoring endpoints."""

import socket

from fastapi import APIRouter, HTTPException, Query

from networking import check_board_reachable, get_board_mac, get_network_info
from routes.boards import usable_board_ipv4
from schemas import TcpSendRequest, TcpSessionRequest
from session_registry import SessionRegistry
from transports import TcpMonitor


router = APIRouter(prefix="/api/tcp")
tcp_sessions = SessionRegistry[TcpMonitor]()


def _tcp_session(session_id: str) -> TcpMonitor:
    monitor = tcp_sessions.get(session_id)
    if monitor is None:
        raise HTTPException(
            status_code=404,
            detail="TCP session not found or already closed.",
        )
    return monitor


@router.post("/session")
def create_tcp_session(request: TcpSessionRequest):
    """Connect a TCP stream to one reachable FPGA board."""
    target_ip = usable_board_ipv4(
        request.target_ip,
        family_error="Only IPv4 TCP targets are supported.",
    )
    if not 1 <= request.target_port <= 65535:
        raise HTTPException(
            status_code=400,
            detail="TCP port must be between 1 and 65535.",
        )

    reachable, board_mac = check_board_reachable(target_ip)
    if not reachable:
        raise HTTPException(
            status_code=409,
            detail=(
                f"Board at {target_ip} is not reachable. "
                "Connect the board before opening TCP."
            ),
        )

    try:
        monitor = TcpMonitor(target_ip, request.target_port)
    except OSError as error:
        raise HTTPException(
            status_code=502,
            detail=f"Could not connect TCP socket: {error}",
        ) from error

    session_id = tcp_sessions.add(monitor)
    network = get_network_info(monitor.local_ip)
    return {
        "session_id": session_id,
        "hostname": socket.gethostname(),
        "computer_ip": network["ip"],
        "computer_mac": network["mac"],
        "adapter": network["adapter"],
        "local_ip": monitor.local_ip,
        "local_port": monitor.local_port,
        "board_mac": board_mac or "N/A",
    }


@router.post("/send")
def send_tcp_data(request: TcpSendRequest):
    """Write text through an existing TCP stream."""
    monitor = _tcp_session(request.session_id)
    try:
        segment = monitor.send(request.message)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except (ConnectionError, OSError) as error:
        raise HTTPException(
            status_code=502,
            detail=f"TCP send failed: {error}",
        ) from error
    return {
        "packet": segment,
        "board_mac": get_board_mac(monitor.target_ip),
    }


@router.get("/packets/{session_id}")
def get_tcp_packets(
    session_id: str,
    after: int = Query(default=0, ge=0),
):
    """Return stream chunks recorded after a sequence number."""
    monitor = _tcp_session(session_id)
    return {
        "packets": monitor.segments_after(after),
        "connected": monitor.connected,
    }


@router.delete("/session/{session_id}")
def close_tcp_session(session_id: str):
    """Close a TCP stream and release its local port."""
    monitor = tcp_sessions.pop(session_id)
    if monitor is not None:
        monitor.close()
    return {"closed": monitor is not None}
