# FPGA Portal

FPGA Portal is a local React and FastAPI dashboard for finding and working with FPGA boards. It provides board reachability checks, ICMP ping, UDP packet monitoring and transmission, a UART terminal, and persistent DHCP discovery.

## Portable Windows application

Build the single-file desktop application from the repository root:

```powershell
.\build-portable.ps1
```

The finished application is `dist\fpga_tester.exe`. End users only need to
download that file and double-click it; Python, Node.js, and a browser are
embedded in the executable. A branded startup splash appears immediately while
the single-file application extracts and initializes its embedded components.

Npcap is still required for DHCP packet capture because it is a Windows network
driver. All other dashboard features run directly from the portable executable.

## Requirements

- Windows with PowerShell or Command Prompt
- Python 3.13
- Node.js 20.19+ or 22.12+
- [Npcap](https://npcap.com/) for DHCP packet capture

Npcap may require the backend to run as Administrator, depending on the options selected during installation.

## Setup and start

From the repository root, create or reuse the local environments:

```powershell
.\setup-env.ps1 -Mode existing
```

Use `-Mode new` to recreate `backend/.venv` before installing dependencies.

Start both services:

```powershell
.\start.ps1 -Mode existing
```

Command Prompt users can run `start.bat`; it prompts for the same choices.

The services are available at:

- Frontend: <http://127.0.0.1:5173>
- Backend API: <http://127.0.0.1:8000>
- Interactive API documentation: <http://127.0.0.1:8000/docs>

## Manual development

Run the backend from its directory so its application modules resolve correctly:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Run the frontend in a second terminal:

```powershell
cd frontend
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

Useful frontend checks:

```powershell
npm.cmd run lint
npm.cmd run build
```

Run the backend tests from `backend/`:

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

## Project layout

```text
backend/
  main.py                 FastAPI application and lifecycle
  routes/                 Board, DHCP, UDP, and UART endpoints
  dhcp.py                 Persistent DHCP capture and device storage
  networking.py           Adapter, MAC, ping, and reachability helpers
  transports.py           UDP and UART session implementations
  schemas.py              API request models
  session_registry.py     Thread-safe live-session ownership
  tests/                  Backend tests
frontend/
  src/app/                React entry point
  src/features/network-dashboard/
    components/           Dashboard shell and protocol views
    lib/                  Shared validation, formatting, and theme helpers
    styles/               Dashboard-only styles
setup-env.ps1             Installs backend and frontend dependencies
start.ps1                 PowerShell launcher
start.bat                 Command Prompt launcher
```

The `reference/` directory is an archived implementation and is not loaded by either active service.

## Device behavior

- A newly registered board remains offline until the backend verifies that its IPv4 address is reachable.
- UDP packets are always sent to the board selected for the active session; the destination IP is not user-editable.
- DHCP discovery runs as a background listener. Wait until the UI reports that it is listening, then restart the board so its DHCP request is captured.
- UART uses standard 8-N-1 framing and supports selectable baud rate and line endings.
