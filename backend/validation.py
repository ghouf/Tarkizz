"""Shared request validation helpers."""

import re
from datetime import datetime, timezone

SESSION_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{1,80}$")


def validate_session_id(value):
    if not isinstance(value, str) or not SESSION_ID_PATTERN.fullmatch(value):
        raise ValueError("invalid sessionId")
    return value


def validate_timestamp(value):
    if not isinstance(value, str):
        raise ValueError("timestamp must be an ISO 8601 string")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as exc:
        raise ValueError("timestamp must be a valid ISO 8601 date/time") from exc
    if parsed.tzinfo is None:
        raise ValueError("timestamp must include a timezone")
    return parsed.astimezone(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def required_text(body, field, limit=160):
    value = body.get(field)
    if not isinstance(value, str) or not value.strip() or len(value.strip()) > limit:
        raise ValueError(f"{field} must be a non-empty string of at most {limit} characters")
    return value.strip()


def validate_shared_session(body, session_id):
    validate_session_id(session_id)
    if body.get("sessionId") != session_id:
        raise ValueError("body sessionId must match the sessionId in the URL")
    from .sessions import require_session
    require_session(session_id)
