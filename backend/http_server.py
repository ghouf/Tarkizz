"""HTTP routing and JSON transport for the backend API."""

import json
import re
import sqlite3
from email import policy
from email.parser import BytesParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

from .camera_events import create_camera_event
from .check_ins import create_check_in
from .presentation_text import extract_presentation_text
from .quiz_generation import MAX_PDF_COUNT, QuizGenerationError, generate_quiz
from .quiz_submissions import get_session_quiz, submit_quiz
from .runtime.config import HOST, MAX_QUIZ_UPLOAD_BYTES, MAX_REQUEST_BYTES, PORT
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
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()
        self.wfile.write(encoded)

    def read_body(self, limit):
        try:
            size = int(self.headers.get("Content-Length", "0"))
        except ValueError as exc:
            raise ValueError("invalid Content-Length") from exc
        if size <= 0 or size > limit:
            raise ValueError(f"request body must be between 1 and {limit} bytes")
        body = self.rfile.read(size)
        if len(body) != size:
            raise ValueError("incomplete request body")
        return body

    def read_json(self):
        body = self.read_body(MAX_REQUEST_BYTES)
        try:
            payload = json.loads(body)
        except (json.JSONDecodeError, UnicodeDecodeError) as exc:
            raise ValueError("request body must be valid JSON") from exc
        if not isinstance(payload, dict):
            raise ValueError("request body must be a JSON object")
        return payload

    def read_quiz_materials(self):
        if self.headers.get_content_type() != "multipart/form-data":
            raise ValueError("upload the course materials as multipart/form-data")

        content_type = self.headers["Content-Type"]
        if "\r" in content_type or "\n" in content_type:
            raise ValueError("invalid Content-Type")
        parser = BytesParser(policy=policy.default)
        upload = parser.parsebytes(b"Content-Type: " + content_type.encode() + b"\r\n\r\n"
                                   + self.read_body(MAX_QUIZ_UPLOAD_BYTES))
        if not upload.is_multipart() or upload.defects:
            raise ValueError("invalid multipart upload")

        pdfs = []
        presentation = None
        for part in upload.iter_parts():
            filename = part.get_filename()
            if part.defects or part.get_content_disposition() != "form-data" or not filename:
                raise ValueError("send each course material as a named file")
            field = part.get_param("name", header="content-disposition")
            data = part.get_payload(decode=True)
            if field == "pdfs" and data and data.startswith(b"%PDF-"):
                pdfs.append(data)
            elif field == "presentation" and data and filename.lower().endswith(".pptx") and presentation is None:
                presentation = data
            else:
                raise ValueError("use pdfs for course PDFs and presentation for one PPTX")
        if len(pdfs) > MAX_PDF_COUNT or (not pdfs and presentation is None):
            raise ValueError(f"upload course material using up to {MAX_PDF_COUNT} PDFs and one PPTX")
        return pdfs, extract_presentation_text(presentation) if presentation is not None else None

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
                self.send_json(200, get_session_quiz(session_id))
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
            r"/sessions/([^/]+)/(camera-events|slide-events|check-ins|quiz|quiz-submissions)",
            urlparse(self.path).path.rstrip("/"),
        )
        if not match:
            self.send_json(404, {"error": "route not found"})
            return
        session_id, resource = match.groups()
        try:
            if resource == "quiz":
                pdfs, slide_text = self.read_quiz_materials()
                self.send_json(201, generate_quiz(session_id, pdfs, slide_text))
                return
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
        except QuizGenerationError as exc:
            self.send_json(502, {"error": str(exc)})
        except sqlite3.IntegrityError:
            labels = {"check-ins": "student already checked in", "quiz-submissions": "student already submitted this quiz"}
            if resource in labels:
                self.send_json(409, {"error": labels[resource]})
            else:
                self.send_json(500, {"error": "internal server error"})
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
