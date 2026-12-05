"""Send camera batches to the existing session API."""

import json
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from backend.validation import validate_session_id

from .output import camera_batch_payload


class DeliveryError(RuntimeError):
    """A batch could not be confirmed."""


class CameraClient:
    def __init__(self, base_url, session_id, timeout=3):
        url = urlsplit(base_url)
        if (url.scheme not in {"http", "https"} or not url.hostname
                or url.username is not None or url.query or url.fragment):
            raise ValueError("backend URL must be an HTTP or HTTPS base URL")
        self.session_id = validate_session_id(session_id)
        self.url = f"{base_url.rstrip('/')}/sessions/{session_id}/camera-events"
        self.timeout = timeout

    def send(self, observations):
        payload = camera_batch_payload(self.session_id, observations)
        timestamp = payload["events"][0]["timestamp"]
        request = Request(self.url, data=json.dumps(payload).encode("utf-8"),
                          headers={"Content-Type": "application/json"}, method="POST")
        try:
            with urlopen(request, timeout=self.timeout) as response:
                if response.status != 201:
                    raise DeliveryError(f"{timestamp}: expected HTTP 201, received {response.status}")
        except HTTPError as exc:
            exc.close()
            if exc.code == 400:
                raise ValueError(f"{timestamp}: backend rejected the camera batch (HTTP 400)") from exc
            if exc.code == 404:
                raise ValueError("camera endpoint or session not found (HTTP 404). "
                                 "Check the backend URL and use an existing session ID.") from exc
            raise DeliveryError(f"{timestamp}: camera batch failed (HTTP {exc.code})") from exc
        except (URLError, OSError) as exc:
            raise DeliveryError(f"{timestamp}: could not confirm delivery ({exc})") from exc
