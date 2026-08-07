"""Native Windows launcher for the self-contained FPGA Tester application."""

from __future__ import annotations

import os
import socket
import sys
import threading
import time
import traceback
from ctypes import windll
from pathlib import Path

# PyInstaller's windowed bootloader intentionally provides no console streams.
# Logging initialization in Uvicorn and Scapy still expects file-like objects.
if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

import uvicorn
from PySide6.QtCore import QTimer, QUrl
from PySide6.QtGui import QCloseEvent, QIcon
from PySide6.QtWidgets import QApplication, QMainWindow
from PySide6.QtWebEngineWidgets import QWebEngineView

from main import app


APP_TITLE = "FPGA Tester"
APP_USER_MODEL_ID = "LogikHaus.FPGATester"
STARTUP_TIMEOUT_SECONDS = 15


def _resource_path(relative_path: str) -> Path:
    """Resolve bundled resources and source-tree resources consistently."""
    bundle_root = getattr(sys, "_MEIPASS", None)
    if bundle_root is not None:
        return Path(bundle_root, relative_path)
    return Path(__file__).resolve().parent.parent / relative_path


def _update_splash_text(message: str) -> None:
    """Update PyInstaller's extraction splash when running from the EXE."""
    try:
        import pyi_splash

        if pyi_splash.is_alive():
            pyi_splash.update_text(message)
    except (ConnectionError, ImportError, OSError, RuntimeError):
        pass


def _close_splash() -> None:
    """Close PyInstaller's extraction splash when the UI is ready."""
    try:
        import pyi_splash

        if pyi_splash.is_alive():
            pyi_splash.close()
    except (ConnectionError, ImportError, OSError, RuntimeError):
        pass


def _show_fatal_error(message: str) -> None:
    """Show startup failures even though the packaged app has no console."""
    _close_splash()
    if sys.platform == "win32":
        windll.user32.MessageBoxW(None, message, APP_TITLE, 0x10)


def _available_loopback_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
        listener.bind(("127.0.0.1", 0))
        return listener.getsockname()[1]


def _wait_for_server(port: int) -> bool:
    deadline = time.monotonic() + STARTUP_TIMEOUT_SECONDS
    while time.monotonic() < deadline:
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=0.25):
                return True
        except OSError:
            time.sleep(0.05)
    return False


class DesktopWindow(QMainWindow):
    def __init__(
        self,
        url: str,
        server: uvicorn.Server,
        server_thread: threading.Thread,
    ) -> None:
        super().__init__()
        self._server = server
        self._server_thread = server_thread

        browser = QWebEngineView(self)
        browser.loadFinished.connect(lambda _loaded: _close_splash())
        browser.setUrl(QUrl(url))
        self.setCentralWidget(browser)
        self.setWindowTitle(APP_TITLE)
        self.resize(1440, 900)
        self.setMinimumSize(1024, 680)

    def closeEvent(self, event: QCloseEvent) -> None:
        self._server.should_exit = True
        self._server_thread.join(timeout=5)
        event.accept()


def run() -> int:
    _update_splash_text("Starting local service...")
    port = _available_loopback_port()
    config = uvicorn.Config(
        app,
        host="127.0.0.1",
        port=port,
        log_level="warning",
        access_log=False,
    )
    server = uvicorn.Server(config)
    server.install_signal_handlers = lambda: None
    server_thread = threading.Thread(
        target=server.run,
        name="fpga-tester-api",
        daemon=True,
    )
    server_thread.start()

    if not _wait_for_server(port):
        server.should_exit = True
        _show_fatal_error("The local application service could not start.")
        return 1

    _update_splash_text("Opening dashboard...")
    if sys.platform == "win32":
        windll.shell32.SetCurrentProcessExplicitAppUserModelID(APP_USER_MODEL_ID)
    qt_application = QApplication(sys.argv)
    qt_application.setApplicationName(APP_TITLE)
    qt_application.setWindowIcon(
        QIcon(str(_resource_path("assets/fpga_tester.ico")))
    )
    window = DesktopWindow(
        f"http://127.0.0.1:{port}",
        server,
        server_thread,
    )
    window.show()
    # Avoid leaving the splash open indefinitely if Chromium fails to emit its
    # load-finished signal on an unusual graphics or security configuration.
    QTimer.singleShot(15_000, _close_splash)
    exit_code = qt_application.exec()

    server.should_exit = True
    server_thread.join(timeout=5)
    return exit_code


if __name__ == "__main__":
    try:
        raise SystemExit(run())
    except SystemExit:
        raise
    except Exception:
        _show_fatal_error(
            "FPGA Tester could not start:\n\n"
            f"{traceback.format_exc(limit=8)}"
        )
        raise
