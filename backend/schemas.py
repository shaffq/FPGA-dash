"""Request models for the FPGA portal API."""

from pydantic import BaseModel


class PingRequest(BaseModel):
    target: str
    count: int = 4


class BoardConnectionRequest(BaseModel):
    target_ip: str


class DhcpListenerRequest(BaseModel):
    network: str | None = None
    restart: bool = False


class UdpSessionRequest(BaseModel):
    target_ip: str
    target_port: int


class UdpSendRequest(BaseModel):
    session_id: str
    message: str
    target_ip: str | None = None
    target_port: int | None = None


class TcpSessionRequest(BaseModel):
    target_ip: str
    target_port: int


class TcpSendRequest(BaseModel):
    session_id: str
    message: str


class UartSessionRequest(BaseModel):
    port: str
    baudrate: int = 115200


class UartSendRequest(BaseModel):
    session_id: str
    data: str
