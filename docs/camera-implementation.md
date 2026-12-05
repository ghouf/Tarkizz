# TarkiZ camera implementation spec

The Python camera adapter writes timestamped classroom counts to JSON files for the backend. It supports one source per run, one event every five seconds in live mode, and a replay mode for testing without a webcam or model weights.

## Repository structure

- `camera/__init__.py` defines the package. Keep it empty.
- `camera/__main__.py` is the entry point for `python -m camera`. It parses options, selects live or replay mode, and uses the same output path in either mode. In live mode, it owns camera capture, sampling, timestamping, and resource cleanup.
- `camera/detector.py` loads the supplied YOLO model once and converts a frame into two values, `people_visible` and `hands_raised`. Keep model-specific code here. Load camera and model dependencies only in live mode so replay can run with Python alone.
- `camera/output.py` builds the shared batch payload and writes each batch as a complete `.json` file in the session folder.
- `camera/client.py` sends the same payload to the existing API when `--backend-url` is specified.
- `camera/replay.py` reads fictional observations from a JSON Lines (`.jsonl`) file. It validates each row and yields its capture time and counts in timestamp order, using the original intervals for timed playback.

## How the pieces fit together

1. Create a session with `POST /sessions` and `{}`, or use the session ID supplied by the slide presenter. Pass that ID to the adapter.
2. In live mode, accept a webcam index or a video file, the supplied weights path, and a configurable detection threshold. Sample one fresh frame every five seconds and record its UTC time before inference. If a frame cannot be read, leave a gap in the event stream. Release the camera on exit.
3. Count visible people in the configured seating area, or across the frame if no area is set. When the supplied model supports hand-raise detection, count each person with a raised hand once. Use `null` for an unavailable measurement and `0` for a measured count of zero. Send aggregate counts only. Process frames locally and use fictional data or footage from consenting volunteers for testing.
4. In replay mode, use the active session ID. Shift the first observation to the replay start time and preserve the gaps between observations. Use the same payload and output path as live mode.
5. By default, collect five observations and write them to `backend/data/camera/<sessionId>/<batch-file>.json`. Replay and video finish by writing any remaining observations. A graceful Ctrl+C also flushes observations still waiting in the batch. The camera publishes each file after writing it fully, and each summary request imports new files for that session before calculating KPIs. Each filename is imported once. An explicit `--backend-url` sends one HTTP request per batch to `POST /sessions/{sessionId}/camera-events`.

## JSON contract

```json
{
  "sessionId": "SESSION_ID_FROM_BACKEND",
  "events": [
    {"timestamp": "2026-12-05T14:01:20Z", "peopleVisible": 4, "handsRaised": 1},
    {"timestamp": "2026-12-05T14:01:25Z", "peopleVisible": 4, "handsRaised": 0}
  ]
}
```

The file's `sessionId` must match its enclosing session folder. For HTTP delivery it must match the URL. Counts are non-negative integers, and `handsRaised` can also be `null`. The capture timestamp stays tied to the observation through inference and storage. `GET /sessions/{sessionId}/summary` returns imported events under `cameraEvents` and aggregate metrics under `kpis.camera`. See the [camera integration guide](camera-yolo-integration.md) for the PowerShell smoke test.

Replay input uses one observation per line and gets its session ID from the command line. These two lines represent samples five seconds apart.

```jsonl
{"timestamp":"2026-12-05T14:01:20Z","peopleVisible":4,"handsRaised":1}
{"timestamp":"2026-12-05T14:01:25Z","peopleVisible":4,"handsRaised":0}
```

## Run the adapter

Run from the repository root with the backend running. Replace `SESSION_ID` with the ID returned by `POST /sessions` or supplied by the presenter. Replay uses Python’s standard library and the bundled fictional observations.

```powershell
python -m camera replay --session-id SESSION_ID --input camera/demo-camera.jsonl
```

For live capture, install the camera dependencies and use your local model weights. Set `--source` to a webcam index or to a local video file path.

```powershell
python -m pip install -r camera/requirements.txt
python -m camera live --session-id SESSION_ID --source 0 --model weights/model.pt
```

Use `--batch-size N` in either mode to change the number of observations per file or request. The backend sees each batch once it is published. With the default five-second sampling interval and a batch size of five, a continuous live feed publishes about every 25 seconds after the first batch.

If the camera and backend run from different locations, set `TARKIZ_CAMERA_DATA_DIR` to a shared directory for both processes. For a remote backend without a shared folder, pass `--backend-url` to send batches directly over HTTP. Live mode accepts `--interval-seconds`, `--confidence`, and `--seating-area LEFT TOP RIGHT BOTTOM` in normalized frame coordinates. It selects boxes by their centers. Video files use the file's frame rate for the sample timeline.

Enable `--pose-hands` only with weights that use the COCO 17-keypoint layout. The demo counts a person once when a sufficiently confident wrist is above its corresponding shoulder. If occlusion prevents determining the count, that observation carries `handsRaised: null`. See [Ultralytics pose documentation](https://docs.ultralytics.com/tasks/pose/#keypoint-index-map).

## Build and verify

1. Run the demo replay with a fresh session. Confirm that one JSON file holds all three observations and that their timestamps and counts appear in the session summary. Request the summary twice and verify that the event count stays the same.
2. Add live capture and YOLO people detection. Check that a valid frame with nobody visible produces zero and that a failed capture produces a gap.
3. Enable hand-raise detection when the supplied model supports it. Verify that a measured zero and an unavailable measurement stay distinct in the summary.
4. Run replay or live capture alongside the slide presenter. Confirm that the shared session contains both event streams and that capture timestamps can be matched to the slides shown at those times.
