"""Local adapter details and FPGA reachability helpers."""

import platform
import re
import socket
import subprocess
import uuid
from ipaddress import ip_address, ip_network
from typing import TypedDict

import psutil
from scapy.all import ARP, Ether, conf, srp1

from dhcp import dhcp_devices


MAC_ADDRESS_PATTERN = re.compile(
    r"(?<![0-9a-f])(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}(?![0-9a-f])",
    re.IGNORECASE,
)
INVALID_MACS = {"00:00:00:00:00:00", "ff:ff:ff:ff:ff:ff"}


class NetworkInfo(TypedDict):
    ip: str
    mac: str
    adapter: str


class LocalNetworkInfo(TypedDict):
    ip: str
    subnet: str
    adapter: str


def _normalize_mac(value: str) -> str:
    return value.replace("-", ":").lower()


def _link_families() -> set:
    return {
        family
        for family in (
            getattr(psutil, "AF_LINK", None),
            getattr(socket, "AF_PACKET", None),
        )
        if family is not None
    }


def get_local_ip_for_target(target_ip: str) -> str:
    """Return the local interface address selected by the routing table."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            # UDP connect performs a local route lookup without sending a packet.
            sock.connect((target_ip, 9))
            return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"


def get_primary_local_ip() -> str:
    """Return the IPv4 address of the machine's primary network adapter."""
    primary_ip = get_local_ip_for_target("8.8.8.8")
    if primary_ip != "127.0.0.1":
        return primary_ip

    try:
        hostname_ip = socket.gethostbyname(socket.gethostname())
        if not ip_address(hostname_ip).is_loopback:
            return hostname_ip
    except (OSError, ValueError):
        pass
    return primary_ip


def get_local_mac(local_ip: str | None = None) -> str:
    """Return the MAC for the adapter that owns ``local_ip`` when possible."""
    if local_ip:
        try:
            link_families = _link_families()
            for addresses in psutil.net_if_addrs().values():
                owns_ip = any(
                    address.family == socket.AF_INET
                    and address.address == local_ip
                    for address in addresses
                )
                if not owns_ip:
                    continue
                for address in addresses:
                    if address.family in link_families and address.address:
                        return _normalize_mac(address.address)
        except Exception:
            pass

    value = uuid.getnode()
    return ":".join(
        f"{(value >> shift) & 0xff:02x}"
        for shift in range(40, -1, -8)
    )


def _adapter_priority(name: str) -> int:
    lowered = name.lower()
    if "ethernet" in lowered:
        return 0
    if "lan" in lowered:
        return 1
    if "wi-fi" in lowered or "wifi" in lowered:
        return 2
    if "wlan" in lowered:
        return 3
    return 4


def get_network_info(preferred_ip: str | None = None) -> NetworkInfo:
    """Return the IPv4 address, MAC, and name of one active adapter."""
    primary_ip = preferred_ip or get_primary_local_ip()
    fallback: NetworkInfo = {
        "ip": primary_ip,
        "mac": get_local_mac(primary_ip),
        "adapter": "N/A",
    }
    try:
        addresses = psutil.net_if_addrs()
        stats = psutil.net_if_stats()
        link_families = _link_families()
        candidates = []

        for name, stat in stats.items():
            if name not in addresses or not stat.isup:
                continue
            ipv4 = None
            mac = None
            for address in addresses[name]:
                if (
                    address.family == socket.AF_INET
                    and not address.address.startswith("127.")
                ):
                    ipv4 = address.address
                elif address.family in link_families and address.address:
                    mac = _normalize_mac(address.address)
            if ipv4:
                candidates.append(
                    (
                        0 if ipv4 == primary_ip else 1,
                        _adapter_priority(name),
                        name.lower(),
                        ipv4,
                        mac,
                        name,
                    )
                )

        if candidates:
            _, _, _, ipv4, mac, name = min(candidates)
            return {
                "ip": ipv4,
                "mac": mac or get_local_mac(ipv4),
                "adapter": name,
            }
    except Exception:
        pass
    return fallback


def get_local_network() -> LocalNetworkInfo:
    """Return the active adapter selected by the machine's routing table."""
    primary_ip = get_primary_local_ip()
    try:
        interface_addresses = psutil.net_if_addrs()
        interface_stats = psutil.net_if_stats()
        candidates = []
        for name, addresses in interface_addresses.items():
            stats = interface_stats.get(name)
            if stats is None or not stats.isup:
                continue
            for address in addresses:
                if (
                    address.family == socket.AF_INET
                    and not address.address.startswith("127.")
                    and address.netmask
                ):
                    parsed_ip = ip_address(address.address)
                    network = ip_network(
                        f"{address.address}/{address.netmask}",
                        strict=False,
                    )
                    candidates.append(
                        (
                            0 if address.address == primary_ip else 1,
                            1 if parsed_ip.is_link_local else 0,
                            _adapter_priority(name),
                            name.lower(),
                            address.address,
                            str(network),
                            name,
                        )
                    )
        if candidates:
            _, _, _, _, local_ip, subnet, adapter = min(candidates)
            return {
                "ip": local_ip,
                "subnet": subnet,
                "adapter": adapter,
            }
    except (AttributeError, OSError, ValueError):
        pass

    try:
        parsed = ip_address(primary_ip)
        if parsed.version == 4 and not parsed.is_loopback:
            return {
                "ip": str(parsed),
                "subnet": str(ip_network(f"{parsed}/24", strict=False)),
                "adapter": "N/A",
            }
    except ValueError:
        pass
    raise RuntimeError("No active network adapter with an IPv4 address was found.")


def get_local_subnet() -> str:
    """Return the preferred active adapter's IPv4 subnet in CIDR notation."""
    return get_local_network()["subnet"]


def _cached_board_mac(target_ip: str) -> str | None:
    discovered_mac = dhcp_devices.find_mac(target_ip)
    if discovered_mac:
        return discovered_mac

    if platform.system().lower() == "windows":
        commands = [["arp", "-a", target_ip]]
    else:
        commands = [
            ["ip", "neigh", "show", target_ip],
            ["arp", "-n", target_ip],
        ]

    for command in commands:
        try:
            result = subprocess.run(
                command,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                text=True,
                timeout=2,
            )
        except (OSError, subprocess.TimeoutExpired):
            continue

        for line in result.stdout.splitlines():
            if target_ip not in line:
                continue
            match = MAC_ADDRESS_PATTERN.search(line)
            if match:
                mac = _normalize_mac(match.group(0))
                if mac not in INVALID_MACS:
                    return mac
    return None


def get_board_mac(target_ip: str) -> str | None:
    """Resolve a valid IPv4 board from DHCP or the neighbor cache."""
    try:
        target = ip_address(target_ip)
    except ValueError:
        return None
    if target.version != 4 or target.is_loopback:
        return None
    return _cached_board_mac(str(target))


def ping_ipv4(target_ip: str, count: int = 1) -> tuple[bool, list[float]]:
    """Ping an IPv4 host and return reachability plus parsed latencies."""
    if platform.system().lower() == "windows":
        command = ["ping", "-n", str(count), "-w", "1000", target_ip]
    else:
        command = ["ping", "-c", str(count), "-W", "1", target_ip]

    try:
        process = subprocess.run(
            command,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            timeout=max(3, count * 2 + 1),
        )
    except (OSError, subprocess.TimeoutExpired):
        return False, []

    matches = re.findall(
        r"time[=<]\s*([0-9.]+)\s*ms",
        process.stdout,
        re.IGNORECASE,
    )
    return process.returncode == 0, [float(value) for value in matches]


def _probe_board_mac(target_ip: str) -> str | None:
    """Actively request a local peer's MAC without trusting stale cache data."""
    try:
        interface, _, gateway = conf.route.route(target_ip)
        if gateway not in (None, "0.0.0.0", target_ip):
            return None
        response = srp1(
            Ether(dst="ff:ff:ff:ff:ff:ff") / ARP(pdst=target_ip),
            iface=interface,
            timeout=1,
            verbose=False,
        )
        if response is not None and response.haslayer(Ether):
            return _normalize_mac(response[Ether].src)
    except Exception:
        pass
    return None


def check_board_reachable(target_ip: str) -> tuple[bool, str | None]:
    """Verify ICMP or an active local ARP response from an FPGA board."""
    ping_succeeded, _ = ping_ipv4(target_ip)
    if ping_succeeded:
        return True, get_board_mac(target_ip)

    # FPGA designs commonly implement ARP but omit ICMP echo support.
    mac = _probe_board_mac(target_ip)
    return mac is not None, mac
