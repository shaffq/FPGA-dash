param(
    [ValidateSet("existing", "new")]
    [string]$Mode = ""
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"

if (-not (Test-Path $backendDir)) { throw "Backend folder not found: $backendDir" }
if (-not (Test-Path $frontendDir)) { throw "Frontend folder not found: $frontendDir" }

if (-not $Mode) {
    Write-Host "Choose environment setup mode:" -ForegroundColor Cyan
    Write-Host "1) Existing setup (reuse backend/.venv if present)"
    Write-Host "2) New setup (recreate backend/.venv and reinstall packages)"
    $choice = Read-Host "Enter 1 or 2"

    switch ($choice) {
        "1" { $Mode = "existing" }
        "2" { $Mode = "new" }
        default { throw "Invalid selection. Please enter 1 or 2." }
    }
}

Write-Host "Setting up Python environment for Python 3.13 using $Mode mode..." -ForegroundColor Cyan

$pythonCommand = $null
$pythonCandidates = @("py", "python")
foreach ($candidate in $pythonCandidates) {
    $cmd = Get-Command $candidate -ErrorAction SilentlyContinue
    if ($cmd) {
        $pythonCommand = $candidate
        break
    }
}

if (-not $pythonCommand) {
    throw "Python was not found on PATH. Install Python 3.13 and try again."
}

$venvPath = Join-Path $backendDir ".venv"

if ($Mode -eq "new" -and (Test-Path $venvPath)) {
    Remove-Item $venvPath -Recurse -Force
}

if (-not (Test-Path $venvPath)) {
    if ($pythonCommand -eq "py") {
        & $pythonCommand -3.13 -m venv $venvPath
    } else {
        & $pythonCommand -m venv $venvPath
    }
}

$venvPython = Join-Path $venvPath "Scripts\python.exe"

& $venvPython -m pip install --upgrade pip
& $venvPython -m pip install -r (Join-Path $backendDir "requirements.txt")

Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
Push-Location $frontendDir
try {
    npm.cmd install
} finally {
    Pop-Location
}

Write-Host "" 
Write-Host "Environment setup complete." -ForegroundColor Green
Write-Host "Use .\start.ps1 to launch the app." -ForegroundColor Green
