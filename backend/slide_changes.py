"""Slide transition endpoint logic. Revisits are stored as separate events."""

from .runtime.storage import connect
from .validation import required_text, validate_shared_session, validate_timestamp


def create_slide_change(session_id, body):
    validate_shared_session(body, session_id)
    timestamp = validate_timestamp(body.get("timestamp"))
    slide_id = required_text(body, "slideId", 80)
    title = required_text(body, "title", 200)
    with connect() as db:
        cursor = db.execute(
            "INSERT INTO slide_events(session_id,timestamp,slide_id,title) VALUES(?,?,?,?)",
            (session_id, timestamp, slide_id, title),
        )
    return {"id": cursor.lastrowid, "sessionId": session_id, "timestamp": timestamp,
            "slideId": slide_id, "title": title}
