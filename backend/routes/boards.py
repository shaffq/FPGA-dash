"""Ping and board-connection endpoints."""

from ipaddress import ip_address

from fastapi import APIRouter, HTTPException

from networking import check_board_reachable, ping_ipv4
from schemas import BoardConnectionRequest, PingRequest


router = APIRouter(prefix="/api")


def usable_board_ipv4(
    value: str,
    *,
    family_error: str = "Enter a usable board IPv4 address.",
) -> str:
    """Parse a unicast FPGA address or localhost for explicit loopback tests."""
    try:
        target = ip_address(value)
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail="Enter a valid IPv4 address.",
        ) from error
    if target.version != 4:
        raise HTTPException(status_code=400, detail=family_error)
    if (
        target.is_unspecified
        or (target.is_loopback and str(target) != "127.0.0.1")
        or target.is_multicast
        or str(target) == "255.255.255.255"
    ):
        raise HTTPException(
            status_code=400,
            detail="Enter a usable board IPv4 address.",
        )
    return str(target)


@router.post("/ping")
def run_ping(request: PingRequest):
    try:
        target = ip_address(request.target)
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail="Enter a valid IPv4 address.",
        ) from error
    if target.version != 4:
        raise HTTPException(
            status_code=400,
            detail="Only IPv4 targets are supported.",
        )
    if not 1 <= request.count <= 10:
        raise HTTPException(
            status_code=400,
            detail="Ping count must be between 1 and 10.",
        )

    success, latencies = ping_ipv4(str(target), request.count)
    return {
        "success": success,
        "latencies": latencies,
        "message": (
            "Ping successful"
            if success
            else f"Host {target} unreachable or timed out."
        ),
    }


@router.post("/boards/connect")
def check_board_connection(request: BoardConnectionRequest):
    """Verify a registered board before the UI marks it online."""
    target_ip = usable_board_ipv4(request.target_ip)
    reachable, mac = check_board_reachable(target_ip)
    if not reachable:
        raise HTTPException(
            status_code=409,
            detail=(
                f"Board at {target_ip} is not reachable. "
                "Check its address and network connection."
            ),
        )
    return {
        "connected": True,
        "ip": target_ip,
        "mac": mac,
        "message": f"Board at {target_ip} is reachable.",
    }
