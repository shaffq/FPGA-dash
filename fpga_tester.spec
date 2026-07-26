# -*- mode: python ; coding: utf-8 -*-

from PyInstaller.utils.hooks import collect_all


scapy_datas, scapy_binaries, scapy_hiddenimports = collect_all("scapy")

a = Analysis(
    ["backend/desktop.py"],
    pathex=["backend"],
    binaries=scapy_binaries,
    datas=[
        ("frontend/dist", "frontend_dist"),
    ] + scapy_datas,
    hiddenimports=scapy_hiddenimports + [
        "uvicorn.lifespan.on",
        "uvicorn.logging",
        "uvicorn.loops.auto",
        "uvicorn.protocols.http.auto",
        "uvicorn.protocols.websockets.auto",
    ],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=1,
)

pyz = PYZ(a.pure)

splash = Splash(
    "assets/splash.png",
    binaries=a.binaries,
    datas=a.datas,
    max_img_size=(760, 480),
    center="active",
)

exe = EXE(
    pyz,
    a.scripts,
    splash,
    splash.binaries,
    a.binaries,
    a.datas,
    [],
    name="fpga_tester",
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
