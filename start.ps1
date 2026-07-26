param(
    [ValidateSet("existing", "new")]
    [string]$Mode = ""
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"
$setupScript = Join-Path $root "setup-env.ps1"

if (-not (Test-Path $backendDir)) {
    throw "Backend folder not found: $backendDir"
}

if (-not (Test-Path $frontendDir)) {
    throw "Frontend folder not found: $frontendDir"
}

if (-not (Test-Path $setupScript)) {
    throw "Setup script not found: $setupScript"
}

if (-not $Mode) {
    Write-Host "Choose setup mode:" -ForegroundColor Cyan
    Write-Host "1) Existing setup"
    Write-Host "2) New setup"
    $choice = Read-Host "Enter 1 or 2"

    switch ($choice) {
        "1" { $Mode = "existing" }
        "2" { $Mode = "new" }
        default { throw "Invalid selection. Please enter 1 or 2." }
    }
}

$startNow = Read-Host "Start backend and frontend now? [Y/n]"
if ($startNow -eq "") { $startNow = "y" }
if ($startNow.ToLower() -ne "y" -and $startNow.ToLower() -ne "yes") {
    Write-Host "Startup cancelled." -ForegroundColor Yellow
    return
}

Write-Host "Checking environment..." -ForegroundColor Cyan
$venvPython = Join-Path $backendDir ".venv\Scripts\python.exe"
$nodeModules = Join-Path $frontendDir "node_modules"
$needsSetup = (
    $Mode -eq "new" -or
    -not (Test-Path $venvPython) -or
    -not (Test-Path $nodeModules)
)

if ($needsSetup) {
    & $setupScript -Mode $Mode
} else {
    Write-Host "Using the existing backend and frontend environments." -ForegroundColor Green
}

Write-Host "Starting backend..." -ForegroundColor Cyan
$backendCommand = "Set-Location '$backendDir'; & '.venv\Scripts\python.exe' -m uvicorn main:app --host 127.0.0.1 --port 8000"
Start-Process powershell -ArgumentList @("-NoExit", "-Command", $backendCommand) -WindowStyle Normal | Out-Null

Write-Host "Starting frontend..." -ForegroundColor Cyan
$frontendCommand = "Set-Location '$frontendDir'; npm.cmd run dev -- --host 127.0.0.1 --port 5173"
Start-Process powershell -ArgumentList @("-NoExit", "-Command", $frontendCommand) -WindowStyle Normal | Out-Null

Write-Host "" 
Write-Host "Backend: http://127.0.0.1:8000" -ForegroundColor Green
Write-Host "Frontend: http://127.0.0.1:5173" -ForegroundColor Green
Write-Host "Both services were launched in separate PowerShell windows." -ForegroundColor Yellow

try {
    Start-Process "http://127.0.0.1:5173"
} catch {
    Write-Host "Could not open the browser automatically. Please open http://127.0.0.1:5173 manually." -ForegroundColor Yellow
}
