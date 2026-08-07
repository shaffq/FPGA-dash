"""API router exports."""

from routes.boards import router as boards_router
from routes.dhcp import router as dhcp_router
from routes.tcp import router as tcp_router
from routes.uart import router as uart_router
from routes.udp import router as udp_router

__all__ = ["boards_router", "dhcp_router", "tcp_router", "uart_router", "udp_router"]
