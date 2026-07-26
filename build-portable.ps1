param(
    [switch]$Clean
)

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$frontendDir = Join-Path $root "frontend"
$buildVenv = Join-Path $root ".build-venv"
$python = Join-Path $buildVenv "Scripts\python.exe"

if ($Clean -and (Test-Path $buildVenv)) {
    Remove-Item -LiteralPath $buildVenv -Recurse -Force
}

if (-not (Test-Path $python)) {
    python -m venv $buildVenv
}

& $python -m pip install --disable-pip-version-check --upgrade pip
if ($LASTEXITCODE -ne 0) {
    throw "Failed to upgrade pip."
}
& $python -m pip install --disable-pip-version-check `
    -r (Join-Path $root "backend\requirements.txt") `
    -r (Join-Path $root "backend\requirements-desktop.txt")
if ($LASTEXITCODE -ne 0) {
    throw "Failed to install the desktop build dependencies."
}

Push-Location $frontendDir
try {
    npm.cmd install
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to install the frontend dependencies."
    }
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to compile the frontend."
    }
} finally {
    Pop-Location
}

Push-Location $root
try {
    & $python -m PyInstaller --clean --noconfirm fpga_tester.spec
    if ($LASTEXITCODE -ne 0) {
        throw "PyInstaller failed to create the executable."
    }
} finally {
    Pop-Location
}

$artifact = Join-Path $root "dist\fpga_tester.exe"
if (-not (Test-Path $artifact)) {
    throw "Build completed without producing $artifact"
}

Write-Host ""
Write-Host "Portable executable created:" -ForegroundColor Green
Write-Host $artifact
