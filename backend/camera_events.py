"""Camera event endpoint logic."""

from .runtime.storage import connect
from .validation import validate_shared_session, validate_timestamp


def create_camera_event(session_id, body):
    validate_shared_session(body, session_id)
    timestamp = validate_timestamp(body.get("timestamp"))
    people = body.get("peopleVisible")
    hands = body.get("handsRaised")
    if isinstance(people, bool) or not isinstance(people, int) or people < 0:
        raise ValueError("peopleVisible must be a non-negative integer")
    if hands is not None and (isinstance(hands, bool) or not isinstance(hands, int) or hands < 0):
        raise ValueError("handsRaised must be null or a non-negative integer")
    with connect() as db:
        cursor = db.execute(
            "INSERT INTO camera_events(session_id,timestamp,people_visible,hands_raised) VALUES(?,?,?,?)",
            (session_id, timestamp, people, hands),
        )
    return {"id": cursor.lastrowid, "sessionId": session_id, "timestamp": timestamp}
