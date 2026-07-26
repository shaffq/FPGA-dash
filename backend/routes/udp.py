"""UDP monitoring endpoints."""

import socket
from ipaddress import ip_address

from fastapi import APIRouter, HTTPException, Query

from networking import check_board_reachable, get_board_mac, get_network_info
from routes.boards import usable_board_ipv4
from schemas import UdpSendRequest, UdpSessionRequest
from session_registry import SessionRegistry
from transports import UdpMonitor


router = APIRouter(prefix="/api/udp")
udp_sessions = SessionRegistry[UdpMonitor]()


def _udp_session(session_id: str) -> UdpMonitor:
    monitor = udp_sessions.get(session_id)
    if monitor is None:
        raise HTTPException(
            status_code=404,
            detail="UDP session not found or already closed.",
        )
    return monitor


@router.post("/session")
def create_udp_session(request: UdpSessionRequest):
    """Open a UDP socket for one reachable FPGA board."""
    target_ip = usable_board_ipv4(
        request.target_ip,
        family_error="Only IPv4 UDP targets are supported.",
    )
    if not 1 <= request.target_port <= 65535:
        raise HTTPException(
            status_code=400,
            detail="UDP port must be between 1 and 65535.",
        )

    reachable, board_mac = check_board_reachable(target_ip)
    if not reachable:
        raise HTTPException(
            status_code=409,
            detail=(
                f"Board at {target_ip} is not reachable. "
                "Connect the board before monitoring UDP."
            ),
        )

    try:
        monitor = UdpMonitor(target_ip, request.target_port)
    except OSError as error:
        raise HTTPException(
            status_code=500,
            detail=f"Could not open UDP socket: {error}",
        ) from error

    session_id = udp_sessions.add(monitor)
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
def send_udp_packet(request: UdpSendRequest):
    """Send a datagram through an existing monitor socket."""
    monitor = _udp_session(request.session_id)
    if request.target_ip is not None:
        try:
            requested_target = str(ip_address(request.target_ip))
        except ValueError as error:
            raise HTTPException(
                status_code=400,
                detail="Enter a valid destination IPv4 address.",
            ) from error
        if requested_target != monitor.target_ip:
            raise HTTPException(
                status_code=400,
                detail="Destination IP is locked to the selected board.",
            )
    target_port = (
        request.target_port
        if request.target_port is not None
        else monitor.target_port
    )
    if not 1 <= target_port <= 65535:
        raise HTTPException(
            status_code=400,
            detail="UDP port must be between 1 and 65535.",
        )
    try:
        packet = monitor.send(request.message, target_port)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except OSError as error:
        raise HTTPException(
            status_code=502,
            detail=f"UDP send failed: {error}",
        ) from error
    return {
        "packet": packet,
        "board_mac": get_board_mac(monitor.target_ip),
    }


@router.get("/packets/{session_id}")
def get_udp_packets(
    session_id: str,
    after: int = Query(default=0, ge=0),
):
    """Return datagrams recorded after a sequence number."""
    return {"packets": _udp_session(session_id).packets_after(after)}


@router.delete("/session/{session_id}")
def close_udp_session(session_id: str):
    """Close a monitor socket and release its local port."""
    monitor = udp_sessions.pop(session_id)
    if monitor is not None:
        monitor.close()
    return {"closed": monitor is not None}
