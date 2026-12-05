"""Runtime configuration shared by backend modules."""

import os
from pathlib import Path

RUNTIME_DIR = Path(__file__).resolve().parent


def read_quiz_settings(path):
    settings = {}
    try:
        lines = path.read_text(encoding="utf-8-sig").splitlines()
    except FileNotFoundError:
        return settings

    for line in lines:
        name, separator, value = line.partition("=")
        name = name.strip()
        if not separator or name not in {"OPENAI_API_KEY", "TARKIZ_QUIZ_MODEL"}:
            continue
        value = value.strip()
        if len(value) >= 2 and value[0] in ('"', "'") and value[-1] == value[0]:
            value = value[1:-1]
        settings[name] = value
    return settings


QUIZ_SETTINGS = read_quiz_settings(RUNTIME_DIR.parents[1] / ".env")
DATABASE_PATH = Path(os.environ.get("TARKIZ_DB", RUNTIME_DIR / "tarkiz.sqlite3"))
CAMERA_DATA_DIR = Path(os.environ.get("TARKIZ_CAMERA_DATA_DIR", RUNTIME_DIR.parent / "data" / "camera"))
HOST = os.environ.get("TARKIZ_HOST", "127.0.0.1")
PORT = int(os.environ.get("TARKIZ_PORT", "8000"))
SESSION_CODE = os.environ.get("TARKIZ_SESSION_CODE", "")
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", QUIZ_SETTINGS.get("OPENAI_API_KEY", "")).strip()
QUIZ_MODEL = os.environ.get("TARKIZ_QUIZ_MODEL", QUIZ_SETTINGS.get("TARKIZ_QUIZ_MODEL") or "gpt-4.1-mini")
MAX_REQUEST_BYTES = 1_000_000
MAX_QUIZ_UPLOAD_BYTES = 16 * 1024 * 1024
