"""FastAPI application entry point for the FPGA portal backend."""

from contextlib import asynccontextmanager
from pathlib import Path
import sys

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from dhcp import dhcp_service
from routes import boards_router, dhcp_router, tcp_router, uart_router, udp_router
from routes.tcp import tcp_sessions
from routes.uart import uart_sessions
from routes.udp import udp_sessions


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        yield
    finally:
        udp_sessions.close_all()
        tcp_sessions.close_all()
        uart_sessions.close_all()
        dhcp_service.close()


app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(boards_router)
app.include_router(udp_router)
app.include_router(tcp_router)
app.include_router(uart_router)
app.include_router(dhcp_router)


def _frontend_directory() -> Path:
    """Locate Vite's compiled assets in source and packaged applications."""
    if getattr(sys, "frozen", False):
        return Path(getattr(sys, "_MEIPASS")) / "frontend_dist"
    return Path(__file__).resolve().parent.parent / "frontend" / "dist"


frontend_directory = _frontend_directory()
if frontend_directory.is_dir():
    # Keep this last so the API routes above take precedence.
    app.mount(
        "/",
        StaticFiles(directory=frontend_directory, html=True),
        name="frontend",
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
