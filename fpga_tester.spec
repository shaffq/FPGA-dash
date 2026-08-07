# -*- mode: python ; coding: utf-8 -*-

from PyInstaller.utils.hooks import collect_all
from PyInstaller.building import splash_templates


scapy_datas, scapy_binaries, scapy_hiddenimports = collect_all("scapy")

# Keep PyInstaller's early extraction splash, while giving it the compact size,
# native window controls, non-topmost behavior, and animated loading indicator
# expected from the desktop version.
splash_templates.position_window = r"""
wm overrideredirect . 0
wm title . "FPGA Tester - Starting"
wm resizable . 0 0
wm geometry . +${x_position}+${y_position}
wm attributes . -topmost 0
"""
splash_templates.splash_canvas_text = splash_templates.splash_canvas_text.replace(
    "-anchor sw",
    "-anchor s",
)
splash_templates.pack_widgets += r"""
.root.canvas create line 160 291 400 291 -fill "#263650" -width 7 -capstyle round -tags progress_track
set progress_x 160
set progress_direction 1
.root.canvas create line 160 291 230 291 -fill "#00aeef" -width 7 -capstyle round -tags progress_bar
.root.canvas create line 212 291 230 291 -fill "#ffb700" -width 7 -capstyle round -tags progress_tip
proc animate_progress {} {
    global progress_x progress_direction
    set progress_x [expr {$progress_x + (4 * $progress_direction)}]
    if {$progress_x >= 330} {set progress_direction -1}
    if {$progress_x <= 160} {set progress_direction 1}
    .root.canvas coords progress_bar $progress_x 291 [expr {$progress_x + 70}] 291
    .root.canvas coords progress_tip [expr {$progress_x + 52}] 291 [expr {$progress_x + 70}] 291
    after 24 animate_progress
}
after 24 animate_progress
"""

a = Analysis(
    ["backend/desktop.py"],
    pathex=["backend"],
    binaries=scapy_binaries,
    datas=[
        ("frontend/dist", "frontend_dist"),
        ("assets/fpga_tester.ico", "assets"),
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
    max_img_size=(560, 354),
    text_pos=(280, 334),
    text_size=10,
    text_color="#aeb8cf",
    text_default="Preparing application...",
    always_on_top=False,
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
    icon="assets/fpga_tester.ico",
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
