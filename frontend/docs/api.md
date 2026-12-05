# Teacher workspace API

This is the proposed read-only contract for the Next.js teacher workspace. The types used by the frontend are in [lib/types.ts](../lib/types.ts). Implement the routes below and set `TARKIZZ_API_BASE_URL` in `.env.local` to the backend prefix, for example `http://127.0.0.1:8000/api/v1`. Restart Next.js after changing the environment. Requests run on the Next.js server and send `Accept: application/json`. Leave the value blank to run with the bundled demo data.

All four requests are GET and have no request body or query parameters. Return `200 OK` with JSON in a `{ "data": ... }` envelope. Return an empty array for a list with no records. The frontend searches and filters the list responses locally. Use unique and stable IDs throughout.

| Endpoint | Path input | Output | Used by |
| --- | --- | --- | --- |
| `GET /me` | None | `{ data: Teacher }` | Account button and institution in the sidebar |
| `GET /classes` | None | `{ data: Classroom[] }` | Landing cards, dashboard totals and schedule, and class filters on Students |
| `GET /students` | None | `{ data: Student[] }` | Students directory and unique-student dashboard total |
| `GET /classes/{id}` | `id`, a URL-encoded classroom ID returned by `/classes` | `{ data: { classroom: Classroom, students: Student[] } }` | Class details and class roster |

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

## Errors and integration scope

Use `404` for unknown class IDs. The class detail page shows a dedicated empty page for this response. Other unsuccessful responses and request failures reach the workspace error state. An error response can use `{ "error": { "code": "class_not_found", "message": "Class not found" } }`.

Demo mode has a fixed teacher profile. Before connecting real rosters, integrate teacher sign-in and forward the authenticated teacher’s identity from Next.js to the backend. The backend should scope every result to that identity and return `401` or `403` for unauthorized access.

The workspace routes above are independent of the session, camera, check-in, and quiz endpoints proposed in the [hackathon plan](../../docs/hackathon-plan.md).
