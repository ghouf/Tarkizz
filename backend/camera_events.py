"""Validate and store camera observations from HTTP or local JSON files."""

import json
import logging

from .runtime.config import CAMERA_DATA_DIR
from .runtime.storage import connect
from .validation import validate_session_id, validate_shared_session, validate_timestamp


LOGGER = logging.getLogger(__name__)
MAX_SQLITE_INTEGER = 2**63 - 1
INSERT_EVENT = "INSERT INTO camera_events(session_id,timestamp,people_visible,hands_raised) VALUES(?,?,?,?)"


def camera_values(body):
    timestamp = validate_timestamp(body.get("timestamp"))
    people = body.get("peopleVisible")
    hands = body.get("handsRaised")
    if type(people) is not int or not 0 <= people <= MAX_SQLITE_INTEGER:
        raise ValueError("peopleVisible must be a non-negative integer")
    if hands is not None and (type(hands) is not int or not 0 <= hands <= MAX_SQLITE_INTEGER):
        raise ValueError("handsRaised must be null or a non-negative integer")
    return timestamp, people, hands


def camera_rows(session_id, body):
    if "events" not in body:
        return [(session_id, *camera_values(body))]

    events = body["events"]
    if not isinstance(events, list) or not events:
        raise ValueError("events must be a non-empty array")
    rows = []
    for index, event in enumerate(events, start=1):
        if not isinstance(event, dict) or event.get("sessionId", session_id) != session_id:
            raise ValueError(f"event {index} must be an object for the batch session")
        try:
            rows.append((session_id, *camera_values(event)))
        except (OverflowError, ValueError) as exc:
            raise ValueError(f"event {index}: {exc}") from exc
    return rows


def create_camera_event(session_id, body):
    validate_shared_session(body, session_id)
    rows = camera_rows(session_id, body)
    with connect() as db:
        if "events" in body:
            db.executemany(INSERT_EVENT, rows)
            return {"sessionId": session_id, "eventCount": len(rows)}
        row = rows[0]
        cursor = db.execute(INSERT_EVENT, row)
        return {"id": cursor.lastrowid, "sessionId": session_id, "timestamp": row[1]}


def import_camera_files(db, session_id):
    """Import new observation files within the caller's SQLite transaction."""
    session_folder = CAMERA_DATA_DIR / validate_session_id(session_id)
    if not session_folder.is_dir():
        return
    imported = {
        row["filename"] for row in db.execute(
            "SELECT filename FROM camera_file_imports WHERE session_id=?", (session_id,)
        )
    }
    pending = []
    for path in sorted(session_folder.glob("*.json")):
        if path.name in imported:
            continue
        try:
            body = json.loads(path.read_text(encoding="utf-8-sig"))
            if not isinstance(body, dict) or body.get("sessionId") != session_id:
                raise ValueError("file must contain data for the folder's session")
            pending.append((path.name, camera_rows(session_id, body)))
        except (OSError, OverflowError, RecursionError, ValueError) as exc:
            LOGGER.warning("Skipping camera file %s: %s", path.name, exc)

    for filename, rows in pending:
        claimed = db.execute(
            "INSERT OR IGNORE INTO camera_file_imports(session_id,filename) VALUES(?,?)",
            (session_id, filename),
        )
        if claimed.rowcount:
            db.executemany(INSERT_EVENT, rows)
