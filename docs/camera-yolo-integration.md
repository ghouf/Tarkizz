# TarkiZ camera integration

The camera adapter runs the supplied YOLO model on a classroom-facing video feed and writes timestamped counts to `backend/data/camera/<sessionId>/`. Use one camera and one session for the hackathon. The backend imports the observations into SQLite for analysis alongside slide changes.

## What the adapter should collect

- **People visible.** Count accepted `person` detections in the seating area. Use the configured area to exclude the instructor’s side of the room when possible. The count describes people visible in the frame. Students check in separately for individual attendance.
- **Observable actions.** Start with how many visible people have a raised hand. Use a model with a suitable action label or a pose model with a tested wrist-and-shoulder rule. A person detector alone supplies the people count. Check the supplied model’s labels or outputs before enabling the action counter. Count each person at most once, even if both hands are raised.
- **Observation time.** Record the frame capture time in UTC as soon as the frame is acquired. Preserve it through inference and upload. The backend stores timestamps to the nearest earlier whole second. Keep the camera and presenter clocks aligned so the backend can match observations to slides.

Use a working webcam or a recording made with consenting volunteers. Process frames locally and send room-level counts only. Leave images, bounding boxes, and student identifiers out of camera events. Use fictional data for the first integration test. Treat detected actions as observations. Use the course QCM to assess understanding.

## Build the adapter

1. Configure the video source, model path, detection confidence threshold, and existing session ID. Use the same session ID as the presenter. For a standalone test, create a session with `POST /sessions` and the JSON body `{}`.
2. Load the model once. Every five seconds, take one fresh frame and timestamp it. Run inference on that frame, count the people in the seating area, and count their raised hands when that signal can be measured. Each payload represents one sampled frame, so summing its counts across frames would count some of the same people repeatedly.
3. Collect observations in batches of five by default and write one JSON file per batch in the session folder. A valid frame with no people produces `peopleVisible: 0`. An unreadable frame produces no event. Use `handsRaised: null` if that signal is unavailable in the sample and `handsRaised: 0` if the signal was measured and no raised hands were detected.
4. Request the session summary to import pending files and calculate KPIs. If the backend cannot access the files, `--backend-url` switches to HTTP delivery. In HTTP mode, `400` indicates an invalid request and `404` indicates an unknown route or session. Timed-out requests are logged without an automatic resend.
5. Support a replay mode that reads timestamped aggregate JSON records without a camera. For a synchronized demo, shift the first record to the new session’s start time and preserve the intervals between records. Give replay and the presenter the same session ID.

## JSON batch accepted by the backend

```json
{
  "sessionId": "replace-with-the-id-returned-by-post-sessions",
  "events": [
    {"timestamp": "2026-12-05T14:01:20Z", "peopleVisible": 4, "handsRaised": 1},
    {"timestamp": "2026-12-05T14:01:25Z", "peopleVisible": 4, "handsRaised": 0}
  ]
}
```

- `sessionId` must match the session folder for file delivery or the URL for HTTP delivery. It refers to a session that already exists.
- `timestamp` must be an ISO 8601 string with a timezone. Send UTC with a `Z` suffix.
- `peopleVisible` must be a non-negative integer. `handsRaised` must be a non-negative integer or `null`.
- For HTTP delivery, `201 Created` returns the session ID and number of stored observations.

The current backend stores these two camera counts. To store additional actions, agree on a field and update the backend’s validation, SQLite schema, and session summary before sending that field from the camera. See the [backend API docs](../backend/apis/README.md) and [camera handler](../backend/camera_events.py).

## Verify the connection without a camera

From the repo root, start the backend in one PowerShell terminal. Use a separate database and data folder for this test.

```powershell
$env:TARKIZ_DB = Join-Path $PWD 'data/camera-smoke-test.sqlite3'
$env:TARKIZ_CAMERA_DATA_DIR = Join-Path $PWD 'data/camera-smoke-test'
python -m backend.runtime
```

In a second terminal, point the camera adapter to the same data folder. Create a session, replay fictional observations into JSON files, and read the resulting KPIs.

```powershell
$baseUrl = 'http://127.0.0.1:8000'
$env:TARKIZ_CAMERA_DATA_DIR = Join-Path $PWD 'data/camera-smoke-test'

$session = Invoke-RestMethod -Method Post -Uri "$baseUrl/sessions" `
    -ContentType 'application/json' -Body '{}'
$sessionUrl = "$baseUrl/sessions/$($session.sessionId)"
$sessionFolder = Join-Path $env:TARKIZ_CAMERA_DATA_DIR $session.sessionId
python -m camera replay --session-id $session.sessionId --input camera/demo-camera.jsonl
Get-ChildItem -LiteralPath $sessionFolder -Filter '*.json'
$summary = Invoke-RestMethod "$sessionUrl/summary"
$summary.cameraEvents
$summary.kpis.camera
```

Confirm that the replay writes one batch file and the summary reports all three observations, with an average people count of `3.67` and two measured hand-raise samples. Fetch the summary again and check that the counts stay the same. During the live demo, check that turning off the camera leaves a gap, a valid empty frame reports `0`, and disabling the action counter reports `null`.

For slide analysis, read `cameraEvents` and `slideEvents` from the same summary and match each observation to the most recent slide transition at or before its timestamp. The backend already returns aggregate camera KPIs. The slide-by-slide interpretation can be added separately using the [hackathon plan](hackathon-plan.md#how-to-connect-the-camera-to-the-slides).
