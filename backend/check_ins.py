"""Student check-in endpoint logic."""

from datetime import datetime, timezone

from .runtime.config import SESSION_CODE
from .runtime.storage import connect
from .validation import required_text, validate_shared_session


def create_check_in(session_id, body):
    validate_shared_session(body, session_id)
    student_id = required_text(body, "studentId", 80)
    code = required_text(body, "sessionCode", 40)
    if not SESSION_CODE:
        raise RuntimeError("check-in session code is not configured")
    if code != SESSION_CODE:
        raise ValueError("invalid sessionCode")
    checked_in_at = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
    with connect() as db:
        cursor = db.execute(
            "INSERT INTO check_ins(session_id,student_id,checked_in_at) VALUES(?,?,?)",
            (session_id, student_id, checked_in_at),
        )
    return {"id": cursor.lastrowid, "sessionId": session_id, "studentId": student_id,
            "checkedInAt": checked_in_at}
