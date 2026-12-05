"""Session creation and existence checks."""

from datetime import datetime, timezone
from uuid import uuid4

from .runtime.storage import connect
from .validation import validate_session_id


def create_session():
    """Create a fresh shared ID for the camera, presenter, students, and dashboard."""
    session_id = str(uuid4())
    created_at = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    with connect() as db:
        db.execute("INSERT INTO sessions(session_id,created_at) VALUES(?,?)", (session_id, created_at))
    return {"sessionId": session_id, "createdAt": created_at}


def require_session(session_id):
    validate_session_id(session_id)
    with connect() as db:
        row = db.execute("SELECT 1 FROM sessions WHERE session_id=?", (session_id,)).fetchone()
    if row is None:
        raise LookupError("sessionId does not exist; create a session first")


def require_student_check_in(session_id, student_id):
    with connect() as db:
        row = db.execute(
            "SELECT 1 FROM check_ins WHERE session_id=? AND student_id=?",
            (session_id, student_id),
        ).fetchone()
    if row is None:
        raise PermissionError("student must check in before submitting the quiz")
