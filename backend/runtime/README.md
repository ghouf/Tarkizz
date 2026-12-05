# Backend runtime skeleton

Run from the repository root with `python -m backend.runtime`. Python includes the SQLite module (`sqlite3`) in its standard library; it does not need a pip install.

Create a session with `POST /sessions` and `{}` to generate the shared UUID before posting session events. The quiz upload uses OpenAI to turn course PDFs into multiple-choice questions. Grading uses the answer key in SQLite and returns topics for the student to review. See the [quiz API contract](../apis/README.md#generate-a-quiz-from-professor-pdfs).

For local quiz generation, create a `.env` file in the project root next to the `backend` folder. Fill in your own values, then start or restart the backend.

```dotenv
OPENAI_API_KEY=
```

Use your OpenAI key. The file is ignored by Git. The backend also reads `TARKIZ_QUIZ_MODEL` from this file if present. Environment variables override values from the file.

## Routes

- `GET /health`
- `POST /sessions/{sessionId}/camera-events`
- `POST /sessions/{sessionId}/slide-events`
- `POST /sessions/{sessionId}/check-ins`
- `POST /sessions/{sessionId}/quiz`
- `GET /sessions/{sessionId}/quiz`
- `POST /sessions/{sessionId}/quiz-submissions`
- `GET /sessions/{sessionId}/summary`

Write payloads include the same `sessionId` as the URL. Camera and slide timestamps require ISO 8601 with a timezone. `TARKIZ_SESSION_CODE` applies only to the optional attendance check-in route. Students can submit quizzes directly, and the session summary lists class review priorities in `quiz.reviewTopics`. Configure `TARKIZ_DB`, `TARKIZ_HOST`, and `TARKIZ_PORT` to change runtime defaults.

Summary attendance rate remains unset until the roster is supplied, so it will not infer class size from check-ins. The existing data contract is in `docs/hackathon-plan.md`.
