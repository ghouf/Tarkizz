# Backend API documentation

Base URL: `http://127.0.0.1:8000`

PDF uploads use multipart form data. Other write requests use JSON and any `sessionId` in the request body must match the ID in the URL. Session IDs may contain letters, numbers, `_`, and `-`. Timestamps must be ISO 8601 values with a timezone (for example, `2026-12-05T14:01:20Z`). Responses use JSON. Invalid requests return `400`. Duplicate check-ins or quiz submissions return `409`.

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

The same endpoint also accepts a batch. Put the session ID at the top level and send a non-empty `events` array.

```json
{
  "sessionId": "session-id",
  "events": [
    {"timestamp": "2026-12-05T14:01:20Z", "peopleVisible": 4, "handsRaised": 1},
    {"timestamp": "2026-12-05T14:01:25Z", "peopleVisible": 4, "handsRaised": 0}
  ]
}
```

A successful batch returns `201` with `sessionId` and `eventCount`. If any observation is invalid, the server returns `400` and stores none of the batch. The local camera adapter saves this same batch shape in `backend/data/camera/<sessionId>/` by default. The session summary imports new files automatically. See the [data handoff](../data/README.md).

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

## Generate a quiz from lecture materials

`POST /sessions/{sessionId}/quiz`

Send up to five PDFs as repeated `pdfs` fields and up to one PPTX in the `presentation` field. Include at least one file. The total multipart request limit is 16 MiB. The URL supplies the session ID. Anyone who can reach the backend can upload course materials and trigger a quiz generation request.

```javascript
const form = new FormData();
for (const file of selectedPdfs) form.append("pdfs", file);
if (presentation) form.append("presentation", presentation);
const response = await fetch(`${apiBase}/sessions/${encodeURIComponent(sessionId)}/quiz`, {
  method: "POST",
  body: form,
});
const result = await response.json();
if (!response.ok) throw new Error(result.error);
```

Let the browser set the multipart `Content-Type` header. The backend sends the course PDFs and extracted PPTX slide text to OpenAI in one generation request when both are supplied. The PPTX input covers readable slide text. Export image-only slides to PDF to include them. The backend uses `OPENAI_API_KEY` and defaults to `gpt-4.1-mini`. An optional `TARKIZ_QUIZ_MODEL` override must support PDF inputs and structured outputs. Student answers are graded locally. [Runtime setup](../runtime/README.md) · [OpenAI file inputs](https://developers.openai.com/api/docs/guides/file-inputs) · [Structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)

Success returns `201` with `sessionId`, `quizId`, and `questionCount` (20 multiple-choice questions on the key course topics). Each successful upload publishes a new version for the session. A missing API key returns `503`, and a provider failure returns `502`.

## Quiz questions

`GET /sessions/{sessionId}/quiz`

Returns `sessionId`, `quizId`, and `questions` for the latest published quiz. Each question carries `id`, `prompt`, `choices`, `topic`, and `slideId` (null for generated quizzes). The answer key stays on the server. If the session has no published quiz, the endpoint uses any existing `qcm-01` data, or returns `quizId: null` and an empty `questions` array.

## Quiz submission

`POST /sessions/{sessionId}/quiz-submissions`

```json
{
  "sessionId": "session-id",
  "studentId": "student-id",
  "quizId": "quiz-id",
  "answers": {
    "q01": "Exact text of the selected choice"
  }
}
```

Use the `quizId` and all question IDs from the quiz the student opened. Pass a stable `studentId` from the frontend so each student can submit once per quiz version. Students submit directly after answering the quiz. A student who opened an earlier published version of the same session can still submit it. A successful submission returns `201` and only the distinct topics associated with incorrect answers, for example `{"weakPoints":["Conservation of energy"]}`. A fully correct submission returns `{"weakPoints":[]}`.

## Dashboard session summary

`GET /sessions/{sessionId}/summary`

Returns camera events, slide transitions, check-ins, quiz submission metadata, weak points, topic-level quiz counts, and a `kpis` object. KPI sections summarize camera counts, timed slide visits, attendance, and quiz topics. Attendance `rosterSize` and rate remain unset until roster data is added. KPI values remain `null`, zero, or empty when there is no corresponding data.

Use `quiz.reviewTopics` for class review. It lists topics missed by at least one student, with the most widely missed topics first. Each entry contains `topic` and `studentsMissed`, the number of distinct students who missed at least one question on that topic across the session's quizzes.

## Local runtime

Start from the repository root:

```powershell
python -m backend.runtime
```

Python includes SQLite (`sqlite3`) in its standard library, so no SQLite pip package is required. Set `TARKIZ_DB`, `TARKIZ_HOST`, and `TARKIZ_PORT` to override database and listener defaults.
