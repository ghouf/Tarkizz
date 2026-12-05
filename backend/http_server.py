"""HTTP routing and JSON transport for the backend API."""

import json
import re
import sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

from .camera_events import create_camera_event
from .check_ins import create_check_in
from .runtime.config import HOST, MAX_REQUEST_BYTES, PORT
from .quiz_submissions import get_quiz, submit_quiz
from .session_summary import get_session_summary
from .sessions import create_session, require_session
from .slide_changes import create_slide_change
from .runtime.storage import initialize_storage
from .validation import validate_session_id


class RequestHandler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def send_json(self, status, payload):
        encoded = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(encoded)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()
        self.wfile.write(encoded)

    def read_json(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError as exc:
            raise ValueError("invalid Content-Length") from exc
        if size <= 0 or size > MAX_REQUEST_BYTES:
            raise ValueError(f"request body must be between 1 and {MAX_REQUEST_BYTES} bytes")
        try:
            payload = json.loads(self.rfile.read(size))
        except (json.JSONDecodeError, UnicodeDecodeError) as exc:
            raise ValueError("request body must be valid JSON") from exc
        if not isinstance(payload, dict):
            raise ValueError("request body must be a JSON object")
        return payload

    def do_OPTIONS(self):
        self.send_json(204, {})

    def do_GET(self):
        path = urlparse(self.path).path.rstrip("/")
        if path == "/health":
            self.send_json(200, {"ok": True, "storage": "sqlite"})
            return
        match = re.fullmatch(r"/sessions/([^/]+)/(quiz|summary)", path)
        if not match:
            self.send_json(404, {"error": "route not found"})
            return
        session_id, resource = match.groups()
        try:
            validate_session_id(session_id)
            require_session(session_id)
            if resource == "quiz":
                self.send_json(200, {"sessionId": session_id, "questions": get_quiz("qcm-01")})
            else:
                self.send_json(200, get_session_summary(session_id))
        except ValueError as exc:
            self.send_json(400, {"error": str(exc)})
        except LookupError as exc:
            self.send_json(404, {"error": str(exc)})

    def do_POST(self):
        if urlparse(self.path).path.rstrip("/") == "/sessions":
            try:
                payload = self.read_json()
                if payload:
                    raise ValueError("session creation does not accept a payload; use an empty JSON object")
                self.send_json(201, create_session())
            except ValueError as exc:
                self.send_json(400, {"error": str(exc)})
            return
        match = re.fullmatch(
            r"/sessions/([^/]+)/(camera-events|slide-events|check-ins|quiz-submissions)",
            urlparse(self.path).path.rstrip("/"),
        )
        if not match:
            self.send_json(404, {"error": "route not found"})
            return
        session_id, resource = match.groups()
        try:
            payload = self.read_json()
            handlers = {"camera-events": create_camera_event, "slide-events": create_slide_change,
                        "check-ins": create_check_in, "quiz-submissions": submit_quiz}
            result = handlers[resource](session_id, payload)
            self.send_json(201, result)
        except ValueError as exc:
            self.send_json(400, {"error": str(exc)})
        except LookupError as exc:
            self.send_json(404, {"error": str(exc)})
        except PermissionError as exc:
            self.send_json(403, {"error": str(exc)})
        except RuntimeError as exc:
            self.send_json(503, {"error": str(exc)})
        except sqlite3.IntegrityError:
            label = "student already checked in" if resource == "check-ins" else "student already submitted this quiz"
            self.send_json(409, {"error": label})
        except Exception:
            self.send_json(500, {"error": "internal server error"})


def serve():
    initialize_storage()
    server = ThreadingHTTPServer((HOST, PORT), RequestHandler)
    print(f"Backend listening at http://{HOST}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
