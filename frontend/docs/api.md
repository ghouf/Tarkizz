# Teacher workspace API

## Connected session QCM backend

With `TARKIZZ_API_BASE_URL` blank, lectures are saved in the current browser and **Generate QCM** uses the Python session API. The Next.js server uses `TARKIZZ_QCM_API_BASE_URL` or defaults to `http://127.0.0.1:8000`. The Python backend needs `OPENAI_API_KEY`. See [the backend API](../../backend/apis/README.md#generate-a-quiz-from-lecture-materials) and [runtime setup](../../backend/runtime/README.md).

1. `POST /sessions` with `{}` creates a session for the lecture. The browser saves its ID for retries.
2. `POST /sessions/{sessionId}/quiz` sends the saved course PDF as multipart field `pdfs` and the saved PPTX as `presentation`, when attached. The backend combines PDF input and readable slide text. Either file can be used on its own. The complete request must fit within 16 MiB. The backend returns `201` with `{ sessionId, quizId, questionCount }` and publishes the QCM to that session.
3. `GET /sessions/{sessionId}/quiz` retrieves the published questions and choices. They open immediately after generation and from **View QCM** in the lecture or Dashboard. The backend retains the answer key.

TD and TP files remain lecture attachments. Regenerate a QCM created before PPTX support to include that lecture’s presentation. The contract below applies when a separate workspace backend is configured.

## Workspace backend contract

The types used by the Next.js teacher workspace are in [lib/types.ts](../lib/types.ts). Implement the routes below and set `TARKIZZ_API_BASE_URL` in `.env.local` to the backend prefix, for example `http://127.0.0.1:8000/api/v1`. Restart Next.js after changing the environment. Requests run on the Next.js server and send `Accept: application/json`. Leave the value blank to use sample classes and modules, with lecture uploads saved in the browser.

GET requests have no request body or query parameters. Use JSON in a `{ "data": ... }` envelope for successful responses and an empty array for a list with no records. Use stable IDs throughout.

| Endpoint | Path input | Output | Used by |
| --- | --- | --- | --- |
| `GET /me` | None | `{ data: Teacher }` | Account button and institution in the sidebar |
| `GET /classes` | None | `{ data: Classroom[] }` | Landing cards, dashboard totals and schedule, and class filters on Students |
| `GET /students` | None | `{ data: Student[] }` | Students directory and unique-student dashboard total |
| `GET /classes/{id}` | `id`, a URL-encoded classroom ID returned by `/classes` | `{ data: { classroom: Classroom, students: Student[] } }` | Class details and class roster |
| `GET /classes/{id}/modules` | Classroom ID | `200 { data: CourseModule[] }` | Module cards on the class page |
| `GET /classes/{id}/modules/{moduleId}` | Classroom and module IDs | `200 { data: { module: CourseModule, lectures: Lecture[] } }` | Module lecture list, materials, and QCM status |
| `POST /classes/{id}/modules/{moduleId}/lectures` | Classroom and module IDs, plus lecture form data | `201 { data: Lecture }` | Upload materials and add a lecture |
| `POST /classes/{id}/modules/{moduleId}/lectures/{lectureId}/qcm` | Classroom, module and lecture IDs | `202 { data: QuizJob }`, or `200` if the quiz is ready | Request QCM generation |
| `GET /classes/{id}/modules/{moduleId}/lectures/{lectureId}/qcm` | Classroom, module and lecture IDs | `200 { data: QuizJob }` | Poll generation and display the generated QCM |

## Response examples

### GET /me

```json
{
  "data": {
    "id": "demo-teacher",
    "name": "Amine El Mansouri",
    "email": "amine@example.test",
    "role": "teacher",
    "institution": "ENSA"
  }
}
```

### GET /classes

```json
{
  "data": [
    {
      "id": "api-1",
      "code": "API-1",
      "subject": "Algorithms & Programming",
      "description": "Problem solving, control structures, and an introduction to algorithms.",
      "term": "Fall 2026",
      "status": "active",
      "theme": "green",
      "studentCount": 32,
      "sessionCount": 8,
      "meeting": {
        "weekday": 1,
        "localTime": "09:00",
        "timeZone": "Africa/Casablanca",
        "room": "B204"
      }
    }
  ]
}
```

`status` is `active` or `archived`. `theme` is one of `green`, `blue`, `purple`, or `amber`. Counts are nonnegative integers. `studentCount` is the size of the enrolled roster and `sessionCount` is the number of completed sessions. Return `meeting: null` for unscheduled classes. When a meeting is set, `weekday` is ISO day of week (Monday = 1 through Sunday = 7), `localTime` is 24-hour `HH:mm` in the supplied IANA `timeZone`, and `room` is the display label.

### GET /students

```json
{
  "data": [
    {
      "id": "STU-001",
      "name": "Lina Amrani",
      "email": "lina.amrani@example.test",
      "classroomIds": ["api-1"]
    }
  ]
}
```

Return one record per student, with all their classroom IDs that this teacher can access. Each ID should resolve to an entry in `GET /classes`.

### GET /classes/api-1

The `data.classroom` object uses the same fields as an item in `GET /classes`. The `data.students` array uses the same fields as `GET /students` and contains only the selected class’s roster. Its length should match `data.classroom.studentCount`.

## Modules and lecture uploads

A module contains `id`, `title`, `description`, and `theme` (the same palette as a class). The module details endpoint returns the latest lectures first.

Send `multipart/form-data` to the lecture creation endpoint. The frontend proxies this upload through its same-origin `/api` route. The backend receives the fields below.

| Field | Input |
| --- | --- |
| `title` | Required string, 1–120 characters after trimming |
| `description` | Optional string, up to 1,000 characters |
| `coursePdf` | One PDF |
| `presentation` | One PPTX |
| `td` | One TD worksheet as PDF, DOCX, or PPTX |
| `tp` | One TP lab as PDF, DOCX, or PPTX |

Require at least one file. Limit each file to 20 MiB and all files together to 50 MiB. Verify the file contents and each resource’s ownership on the backend. Store the files and lecture together so a failed upload does not leave a visible partial lecture. Return a stable lecture ID, a UTC `createdAt`, and attachment metadata. Use authorized or signed HTTP(S) download URLs and an attachment response with the original filename. Use `413` for uploads above the size limit, `415` for unsupported media, and `422` for invalid fields.

The frontend sends a UUID in `Idempotency-Key` and reuses it when a teacher retries the same form. Scope the key to the teacher and module. Return the original lecture for a matching retry and `409` if the key was already used for different form contents.

```json
{
  "data": {
    "id": "lecture-01",
    "title": "Introduction to machine learning",
    "description": "Train and evaluate a simple classifier.",
    "createdAt": "2026-12-05T15:00:00Z",
    "materials": [
      {
        "kind": "coursePdf",
        "filename": "intro.pdf",
        "sizeBytes": 4830,
        "downloadUrl": "https://files.example.test/lectures/lecture-01/intro.pdf"
      }
    ],
    "qcm": null
  }
}
```

## Generate a QCM

The QCM button sends a POST with no body. The classroom, module, and lecture IDs identify the saved materials. Use the course PDF and PPTX as sources when present. Allow generation from either source alone. Return `422` if both are missing. TD and TP files are excluded from this request. The backend owns document extraction and question generation.

Return the existing in-progress or ready job on repeated requests for the same lecture. A request after a failed job may start a new job. Return `{ "data": { "id": "qcm-01", "status": "queued" } }` with status `202` when generation starts. The frontend polls GET every 2.5 seconds while queued or processing. Include the current job in each lecture’s `qcm` field so refreshing the module restores its status. Return `qcm: null` until a job exists and `404` for a GET on a nonexistent job.

The job has an `id` and one of these statuses.

- `queued` or `processing` returns the job ID and status.
- `failed` adds a short user-facing `message`.
- `ready` adds `questions` for the teacher to review.

```json
{
  "data": {
    "id": "qcm-01",
    "status": "ready",
    "questions": [
      {
        "id": "q-01",
        "prompt": "What does a validation set help evaluate?",
        "choices": [
          { "id": "a", "text": "Choices made during model development" },
          { "id": "b", "text": "Whether training data was collected on a weekday" }
        ],
        "correctChoiceId": "a"
      }
    ]
  }
}
```

Keep the answer key restricted to the authorized teacher. Publishing a QCM to a student session is a separate workflow.

## Errors and integration scope

Use `404` for unknown class IDs. The class detail page shows a dedicated empty page for this response. Other unsuccessful responses and request failures reach the workspace error state. An error response can use `{ "error": { "code": "class_not_found", "message": "Class not found" } }`.

Demo mode has a fixed teacher profile. Before connecting real rosters, integrate teacher sign-in and forward the authenticated teacher’s identity from Next.js to the backend. The backend should scope every result to that identity and return `401` or `403` for unauthorized access.

The workspace routes above are independent of the session, camera, check-in, and quiz endpoints proposed in the [hackathon plan](../../docs/hackathon-plan.md).
