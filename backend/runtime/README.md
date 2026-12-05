# Backend runtime skeleton

Run from the repository root with `python -m backend.runtime`. Python includes the SQLite module (`sqlite3`) in its standard library; it does not need a pip install.

This runtime contains no sample roster, camera events, slide content, quiz prompts, or answers. It creates only an empty SQLite schema at first launch. Add the team's data when it arrives. Create a session with `POST /sessions` and `{}` to generate the shared UUID before posting session events. Quiz questions and their answer keys belong in the server-side `quiz_questions` table; grading reads the key there and never returns it from `GET /sessions/{sessionId}/quiz`.

## Routes

- `GET /health`
- `POST /sessions/{sessionId}/camera-events`
- `POST /sessions/{sessionId}/slide-events`
- `POST /sessions/{sessionId}/check-ins`
- `GET /sessions/{sessionId}/quiz`
- `POST /sessions/{sessionId}/quiz-submissions`
- `GET /sessions/{sessionId}/summary`

Write payloads include the same `sessionId` as the URL. Camera and slide timestamps require ISO 8601 with a timezone. Configure the check-in code with `TARKIZ_SESSION_CODE`; check-ins remain disabled until a code is supplied. Configure `TARKIZ_DB`, `TARKIZ_HOST`, and `TARKIZ_PORT` to change runtime defaults.

Summary attendance rate remains unset until the roster is supplied, so it will not infer class size from check-ins. The existing data contract is in `docs/hackathon-plan.md`.
