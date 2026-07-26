"""DHCP discovery endpoints."""

from ipaddress import ip_address, ip_network

from fastapi import APIRouter, HTTPException

from dhcp import dhcp_devices, dhcp_error_detail, dhcp_service
from networking import get_local_network
from schemas import DhcpListenerRequest


router = APIRouter(prefix="/api/dhcp")


@router.get("/local-subnet")
def get_local_subnet_endpoint():
    """Return the auto-detected local subnet."""
    try:
        return get_local_network()
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error


@router.post("/listener")
def start_dhcp_listener(request: DhcpListenerRequest):
    """Start or reuse the persistent background DHCP listener."""
    try:
        network = (
            ip_network(request.network, strict=False)
            if request.network
            else None
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail="Enter a valid IPv4 subnet.",
        ) from error
    if network is not None and network.version != 4:
        raise HTTPException(
            status_code=400,
            detail="Enter a valid IPv4 subnet.",
        )
    try:
        local_network = get_local_network()
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    if network is None:
        network = ip_network(local_network["subnet"], strict=False)
    elif ip_address(local_network["ip"]) not in network:
        raise HTTPException(
            status_code=400,
            detail=(
                f"The selected subnet {network} does not contain this "
                f"computer's active address {local_network['ip']}."
            ),
        )
    network_text = str(network)

    try:
        monitor = dhcp_service.start(
            network_text,
            restart=request.restart,
            interface_ip=local_network["ip"],
        )
    except Exception as error:
        raise HTTPException(
            status_code=503,
            detail=dhcp_error_detail(str(error)),
        ) from error

    return {
        "state": monitor.state,
        "listening": monitor.listening,
        "paused": monitor.paused,
        "network": monitor.network_text,
        "interface": monitor.interface_name,
        "interface_ip": monitor.interface_ip,
        "message": f"DHCP listener active on {monitor.interface_name}.",
    }


@router.post("/listener/pause")
def pause_dhcp_listener():
    """Temporarily ignore DHCP traffic while keeping the capture open."""
    try:
        status = dhcp_service.pause()
    except RuntimeError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    return {**status, "message": "DHCP listener paused."}


@router.post("/listener/resume")
def resume_dhcp_listener():
    """Resume a paused DHCP listener."""
    try:
        status = dhcp_service.resume()
    except RuntimeError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    return {**status, "message": "DHCP listener resumed."}


@router.delete("/listener")
def stop_dhcp_listener():
    """Stop the DHCP listener without removing discovered devices."""
    status = dhcp_service.stop()
    return {**status, "message": "DHCP listener stopped."}


@router.get("/devices")
def get_dhcp_devices():
    """Return devices captured by the background listener."""
    status = dhcp_service.status()
    error = status["error"]
    return {
        "devices": dhcp_devices.snapshot(),
        "state": status["state"],
        "listening": status["listening"],
        "paused": status["paused"],
        "interface": status["interface"],
        "interface_ip": status["interface_ip"],
        "network": status["network"],
        "error": dhcp_error_detail(error) if isinstance(error, str) else None,
    }
