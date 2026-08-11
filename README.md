 Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
 
 # FPGA Tester

FPGA Tester is a Windows desktop application for finding FPGA boards and checking how they communicate with your computer. It provides a simple interface for:

- Adding and checking FPGA boards on your network
- Finding new devices through DHCP
- Sending and receiving UDP packets
- Opening and monitoring TCP connections
- Checking whether a board responds to ping
- Viewing serial output and sending UART commands

The application is distributed as a portable Windows EXE. It runs entirely on your computer and does not require a hosted web service.

## Run the portable application

Use this option if you only need to run FPGA Tester and do not plan to change its code.

1. Open the `dist` folder.
2. Double-click `fpga_tester.exe`.
3. Wait for the startup window to finish. The dashboard will open automatically.

The application includes its Python service, compiled interface, and embedded desktop window. Python, Node.js, and a separate web browser do not need to be installed to run the EXE.

Windows may show a SmartScreen warning because the application is not digitally signed. Only choose **More info > Run anyway** if you received the file from a source you trust.

### Optional requirement for device discovery

The **Find devices** page needs [Npcap](https://npcap.com/) to listen for DHCP traffic. Install Npcap before using that feature. Windows may also require FPGA Tester to be run as Administrator.

All other features can be used without Npcap.

## Developer setup from source code

This section is only for developers who want to edit or test the source code. End users should run `dist\fpga_tester.exe` instead.

The interface is built with React and communicates with a local FastAPI service. The development tools open the interface in a browser for debugging, but this is not a separate hosted web edition of FPGA Tester. The portable build embeds the interface in its own desktop window.

### What you need

Install the following software first:

- Windows 10 or Windows 11
- Python 3.13
- Node.js 20.19 or newer, or Node.js 22.12 or newer
- An internet connection for the first setup
- Npcap if you want to use DHCP device discovery

When installing Python, select the option that adds Python to `PATH`. After installing Python or Node.js, close and reopen any Command Prompt or PowerShell windows.

### Start the development environment using `start.bat`

1. Download or copy the complete project folder to your computer.
2. Open the project folder.
3. Double-click `start.bat`.
4. When asked whether to use the existing or new setup, enter `E`.
5. When asked whether to start the backend and frontend, enter `Y` or press Enter.
6. Wait while the required packages are installed. This can take several minutes the first time.
7. The dashboard should open automatically at <http://127.0.0.1:5173>.

Two command windows will remain open while FPGA Tester is running. Keep both windows open. To stop the application, close both of them.

### Start the development environment using PowerShell

Open the project folder in File Explorer, click the address bar, type `powershell`, and press Enter. Then run:

```powershell
.\setup-env.ps1 -Mode existing
```

After setup finishes, start the application with:

```powershell
.\start.ps1 -Mode existing
```

Press Enter when asked whether to start now. The backend and frontend will open in separate PowerShell windows, followed by the dashboard in your browser.

If PowerShell reports that script execution is disabled, use these commands instead:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\setup-env.ps1 -Mode existing
powershell -NoProfile -ExecutionPolicy Bypass -File .\start.ps1 -Mode existing
```

Use `-Mode new` only when you want to remove and recreate the Python environment, such as after a damaged installation or a major dependency change.

## How to use FPGA Tester

### 1. Add a board manually

1. Open **FPGA boards** from the left sidebar.
2. Enter a board name, IPv4 address, and UDP/TCP port.
3. Add an optional description.
4. Click **Add board**.
5. Make sure the board is powered on and connected to the same network as the computer.
6. Click **Connect** to check whether the board is reachable.

The optional **Look up a real board** menu can fill in a board name and description from an online community catalog. You must still enter the board's own IP address and communication port.

The board list is kept for the current session. Closing the application clears the list, so add the boards again the next time you start FPGA Tester.

### 2. Find a board automatically

Use this when a new board is configured to obtain an address through DHCP and you do not know its IP address.

1. Install Npcap and, if necessary, run FPGA Tester as Administrator.
2. Open **Find devices**.
3. Click **Start** and confirm that the listening status is active.
4. Restart or reconnect the FPGA board so it sends a new DHCP request.
5. Wait for the device to appear in the list.
6. Click **Add board**, check its name and port, and confirm it.

You can pause, resume, restart, or stop the listener using the buttons at the top of the page.

### 3. Check a board with Ping

1. Open **Ping**.
2. Select an added board, or choose the custom IP option and enter an address.
3. Click **Run test**.
4. Read the replies and timing results on the right.

A failed ping can mean the board is offline, the address is wrong, the devices are on different networks, or a firewall is blocking ping traffic.

### 4. Monitor and test UDP

1. Add the board and click **Connect** on the FPGA boards page.
2. Click the board's **Monitor** button, or open **UDP** and select an online board from the sidebar.
3. Confirm the destination address and port.
4. Enter a short message and click **Send packet**.
5. Sent and received packets will appear in the table. Select a row to see its full contents.

UDP does not guarantee that a packet arrives. The FPGA must be configured to listen on the selected UDP port and send replies to the computer when a response is expected.

### 5. Monitor and test TCP

1. Add the board and click **Connect**.
2. Confirm that the FPGA is running a TCP server on the configured port.
3. Open **TCP** and select the online board from the sidebar.
4. Enter a message and click **Send data**.
5. Sent and received TCP data will appear in the table.

Unlike UDP, TCP must establish a connection first. The TCP page cannot open if nothing is listening on the board's configured port.

### 6. Use the UART terminal

1. Connect the board to the computer with the correct USB or serial cable.
2. Open **UART**.
3. Select the board's COM port.
4. Choose the baud rate used by the FPGA design.
5. Choose the required line ending: none, CR, LF, or CR+LF.
6. Click **Connect**.
7. View incoming serial messages, or type a command and press Enter to send it.
8. Click **Disconnect** before unplugging the board.

If the port is missing, install the board's USB-to-serial driver and click the refresh button. Close Tera Term, PuTTY, or any other application already using the same COM port.

## Closing the application

- Portable EXE: close the FPGA Tester window.
- Development environment: close both the backend and frontend command windows.

## Build a new portable EXE

After changing the source code or application icon, open PowerShell in the project folder and run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\build-portable.ps1
```

On a newly downloaded copy, this command automatically creates `.build-venv`, installs the Python and frontend build dependencies, and compiles the application. The build can take several minutes and requires an internet connection the first time.

The finished application will be:

```text
dist\fpga_tester.exe
```

For later builds, the existing `.build-venv` is reused to save time. To delete and recreate only that Python build environment before packaging, run:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\build-portable.ps1 -Clean
```

`-Clean` is unnecessary for the first build because `.build-venv` does not exist yet. Use it when build dependencies have changed or the existing environment may be damaged. It does not remove `frontend\node_modules` or other generated folders.

Building may use more than 1 GB of temporary disk space. The following generated folders can be deleted after a successful build and will be recreated when needed:

```text
.build-venv\
build\
frontend\dist\
frontend\node_modules\
```

You may also delete `dist\fpga_tester.exe` if you no longer need that build. Keep `assets\fpga_tester.ico`, `assets\splash.png`, `fpga_tester.spec`, and all source and dependency files.

## Troubleshooting

### PowerShell says `build-portable.ps1` is not digitally signed

Windows may block a PowerShell script downloaded from the internet. Run the build with a one-time execution-policy bypass:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\build-portable.ps1
```

This applies only to the new PowerShell process used for the build; it does not permanently change the system execution policy and does not require Administrator access.

### Python was not found

Install Python 3.13 and make sure **Add Python to PATH** is selected. Open a new terminal and check:

```powershell
python --version
```

### `npm` is not recognized

Install a supported version of Node.js, reopen the terminal, and check:

```powershell
node --version
npm --version
```

### The development dashboard does not open

Keep the two service windows open and visit <http://127.0.0.1:5173> manually. If either window reports that port `5173` or `8000` is already in use, close an older FPGA Tester session and try again.

### A board will not connect

Check that the board is powered on, its IP address is correct, and both devices are on the same network. Also check Windows Firewall and any managed-network rules that may block local traffic.

### DHCP discovery finds nothing

Confirm that Npcap is installed, run FPGA Tester as Administrator, start the listener before restarting the board, and verify that the displayed network adapter and subnet are correct.

### TCP will not open

Confirm that the FPGA is actively listening for TCP connections on the exact IP address and port entered on the FPGA boards page.

### UART reports that the port is busy

Only one application can normally use a COM port at a time. Close other serial-terminal software and reconnect.

## Developer reference

The following local addresses are available only while running the development environment. They listen on the local computer and are not a hosted web deployment:

- Dashboard: <http://127.0.0.1:5173>
- Backend API: <http://127.0.0.1:8000>
- Interactive API documentation: <http://127.0.0.1:8000/docs>

To run the services manually, start the backend from the `backend` folder:

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Then start the frontend in a second terminal:

```powershell
cd frontend
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

Useful frontend checks:

```powershell
npm.cmd run lint
npm.cmd run build
```

## Project folders

```text
backend/                  FastAPI service and hardware communication
  routes/                 Board, DHCP, UDP, TCP, and UART endpoints
frontend/                 React dashboard
  src/                    Interface source code
assets/                   Desktop icon and startup image
build-portable.ps1        Creates the portable Windows application
setup-env.ps1             Installs source-development dependencies
start.ps1 / start.bat     Starts the source-development version
fpga_tester.spec          PyInstaller packaging configuration
```
