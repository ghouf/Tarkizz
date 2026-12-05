"""Write complete camera batches to the backend data folder."""

import json
from datetime import timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from uuid import uuid4

from backend.runtime.config import CAMERA_DATA_DIR
from backend.validation import validate_session_id


def camera_batch_payload(session_id, observations):
    return {
        "sessionId": session_id,
        "events": [
            {
                "timestamp": captured_at.astimezone(timezone.utc).isoformat().replace("+00:00", "Z"),
                "peopleVisible": people_visible,
                "handsRaised": hands_raised,
            }
            for captured_at, people_visible, hands_raised in observations
        ],
    }


class CameraFileWriter:
    def __init__(self, session_id):
        self.session_id = validate_session_id(session_id)
        self.folder = CAMERA_DATA_DIR / self.session_id
        self.folder.mkdir(parents=True, exist_ok=True)

    def send(self, observations):
        payload = camera_batch_payload(self.session_id, observations)
        target = self.folder / f"{uuid4().hex}.json"
        temporary = NamedTemporaryFile(mode="w", encoding="utf-8", dir=self.folder,
                                       suffix=".tmp", delete=False)
        staging = Path(temporary.name)
        try:
            with temporary:
                json.dump(payload, temporary)
                temporary.write("\n")
            staging.replace(target)
        finally:
            staging.unlink(missing_ok=True)
