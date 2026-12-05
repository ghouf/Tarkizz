# Backend API documentation

Base URL: `http://127.0.0.1:8000`

All write requests use JSON. The `sessionId` in the request body must match the ID in the URL. Session IDs may contain letters, numbers, `_`, and `-`. Timestamps must be ISO 8601 values with a timezone (for example, `2026-12-05T14:01:20Z`). Responses use JSON. Invalid requests return `400`; duplicate check-ins or quiz submissions return `409`.

## Create a session

`POST /sessions` with an empty JSON object (`{}`). The backend generates a UUID and returns it with `createdAt`. Use that exact `sessionId` in every camera, slide, check-in, quiz, and dashboard request. Other session routes return `404` for an ID that was not created.

## Health

`GET /health`

Returns whether the API is running and which storage backend it uses.

## Camera event

`POST /sessions/{sessionId}/camera-events`

```json
{
  "sessionId": "session-id",
  "timestamp": "2026-12-05T14:01:20Z",
  "peopleVisible": 4,
  "handsRaised": null
}
```

`peopleVisible` is a non-negative integer. `handsRaised` is a non-negative integer or `null` when that signal is not measured.

## Slide change

`POST /sessions/{sessionId}/slide-events`

```json
{
  "sessionId": "session-id",
  "timestamp": "2026-12-05T14:01:00Z",
  "slideId": "slide-id",
  "title": "Slide title"
}
```

Every transition is stored, including revisits.

## Student check-in

`POST /sessions/{sessionId}/check-ins`

```json
{
  "sessionId": "session-id",
  "studentId": "student-id",
  "sessionCode": "provided-by-the-team"
}
```

The session code is configured with the `TARKIZ_SESSION_CODE` environment variable. Check-in returns `503` until a code is configured. A student can check in once per session.

## Quiz questions

`GET /sessions/{sessionId}/quiz`

Returns quiz questions and choices without the answer key. The response is empty until the team adds quiz data to the server-side `quiz_questions` table. No quiz questions or answer keys are bundled with the backend.

## Quiz submission

`POST /sessions/{sessionId}/quiz-submissions`

```json
{
  "sessionId": "session-id",
  "studentId": "student-id",
  "quizId": "quiz-id",
  "answers": {
    "question-id": "choice-id"
  }
}
```

Answer keys are read from server-side quiz data and graded by the backend. The student must first check in to the same session. Until quiz data is added, submissions return `503`. One submission per student and quiz is accepted per session.

## Dashboard session summary

`GET /sessions/{sessionId}/summary`

Returns camera events, slide transitions, check-ins, quiz submissions, student results, topic-level quiz counts, and a `kpis` object. KPI sections summarize camera counts, timed slide visits, attendance, and quiz performance. Attendance `rosterSize` and rate remain unset until roster data is added; the API does not infer a roster from check-ins. KPI values remain `null`, zero, or empty when there is no corresponding data.

## Local runtime

Start from the repository root:

```powershell
python -m backend.runtime
```

Python includes SQLite (`sqlite3`) in its standard library, so no SQLite pip package is required. Set `TARKIZ_DB`, `TARKIZ_HOST`, and `TARKIZ_PORT` to override database and listener defaults.
