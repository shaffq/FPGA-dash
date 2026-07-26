@echo off
setlocal

set ROOT=%~dp0
set BACKEND_DIR=%ROOT%backend
set FRONTEND_DIR=%ROOT%frontend
set SETUP_SCRIPT=%ROOT%setup-env.ps1

if not exist "%BACKEND_DIR%" (
    echo Backend folder not found: %BACKEND_DIR%
    exit /b 1
)

if not exist "%FRONTEND_DIR%" (
    echo Frontend folder not found: %FRONTEND_DIR%
    exit /b 1
)

if not exist "%SETUP_SCRIPT%" (
    echo Setup script not found: %SETUP_SCRIPT%
    exit /b 1
)

set MODE=
set /p MODE=Use existing setup (E) or new setup (N)? [E/N]: 
if /I "%MODE%"=="N" (
    set MODE_ARG=-Mode new
) else (
    set MODE_ARG=-Mode existing
)

set START=
set /p START=Start backend and frontend now? [Y/N]: 
if "%START%"=="" set START=Y
if /I not "%START%"=="Y" (
    echo Startup cancelled.
    exit /b 0
)

echo Checking environment...
set NEED_SETUP=
if /I "%MODE%"=="N" set NEED_SETUP=1
if not exist "%BACKEND_DIR%\.venv\Scripts\python.exe" set NEED_SETUP=1
if not exist "%FRONTEND_DIR%\node_modules" set NEED_SETUP=1

if defined NEED_SETUP (
    powershell -NoProfile -ExecutionPolicy Bypass -File "%SETUP_SCRIPT%" %MODE_ARG%
    if errorlevel 1 exit /b 1
) else (
    echo Using the existing backend and frontend environments.
)

start "Backend" cmd /k "cd /d ""%BACKEND_DIR%"" && "".venv\Scripts\python.exe"" -m uvicorn main:app --host 127.0.0.1 --port 8000"
start "Frontend" cmd /k "cd /d ""%FRONTEND_DIR%"" && npm.cmd run dev -- --host 127.0.0.1 --port 5173"

echo.
echo Backend: http://127.0.0.1:8000
echo Frontend: http://127.0.0.1:5173
echo Both services were launched in separate Command Prompt windows.
start http://127.0.0.1:5173
