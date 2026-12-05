"""Runtime configuration shared by backend modules."""

import os
from pathlib import Path

RUNTIME_DIR = Path(__file__).resolve().parent
DATABASE_PATH = Path(os.environ.get("TARKIZ_DB", RUNTIME_DIR / "tarkiz.sqlite3"))
HOST = os.environ.get("TARKIZ_HOST", "127.0.0.1")
PORT = int(os.environ.get("TARKIZ_PORT", "8000"))
SESSION_CODE = os.environ.get("TARKIZ_SESSION_CODE", "")
MAX_REQUEST_BYTES = 1_000_000
