"""Collect live camera observations or replay a saved sequence."""

import argparse
import logging
from datetime import datetime, timedelta, timezone
from math import isfinite
from pathlib import Path
from time import monotonic, sleep

from .client import CameraClient, DeliveryError
from .output import CameraFileWriter
from .replay import replay_observations


LOGGER = logging.getLogger("camera")


def parse_args(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--session-id", required=True, help="Existing backend session ID")
    common.add_argument("--backend-url", help="Send over HTTP instead of writing local JSON files")
    common.add_argument("--batch-size", type=int, default=5,
                        help="Observations per JSON file or HTTP request (default: 5)")
    modes = parser.add_subparsers(dest="mode", required=True)

    replay = modes.add_parser("replay", parents=[common], help="Replay saved aggregate observations")
    replay.add_argument("--input", required=True, type=Path, help="Path to a JSON Lines file")

    live = modes.add_parser("live", parents=[common], help="Sample a webcam or local video file")
    live.add_argument("--source", required=True, help="Webcam index or video file path")
    live.add_argument("--model", required=True, type=Path, help="Path to local YOLO weights")
    live.add_argument("--interval-seconds", type=float, default=5)
    live.add_argument("--confidence", type=float, default=0.5)
    live.add_argument("--seating-area", nargs=4, type=float, metavar=("LEFT", "TOP", "RIGHT", "BOTTOM"),
                      help="Optional seating rectangle in normalized frame coordinates (0–1)")
    live.add_argument("--pose-hands", action="store_true", help="Enable hand counts for a COCO pose model")

    args = parser.parse_args(argv)
    if args.batch_size <= 0:
        parser.error("--batch-size must be greater than zero")
    if args.mode == "live":
        if not isfinite(args.interval_seconds) or args.interval_seconds <= 0:
            parser.error("--interval-seconds must be finite and greater than zero")
        if not 0 < args.confidence <= 1:
            parser.error("--confidence must be greater than zero and at most 1")
        if args.seating_area:
            left, top, right, bottom = args.seating_area
            if not (0 <= left < right <= 1 and 0 <= top < bottom <= 1):
                parser.error("--seating-area must be an ordered rectangle within [0, 1]")
    return args


def webcam_frames(capture, interval):
    next_sample = monotonic()
    while True:
        ok, frame = capture.read()
        now = monotonic()
        if now >= next_sample:
            next_sample = now + interval
            if ok and frame is not None:
                yield datetime.now(timezone.utc), frame
            else:
                LOGGER.warning("Camera frame unavailable. Skipping this sample.")
        if not ok or frame is None:
            sleep(min(0.1, interval))


def video_frames(capture, fps, interval):
    if not isfinite(fps) or fps <= 0:
        raise ValueError("the video has no usable frame rate")
    started_at = datetime.now(timezone.utc)
    clock_start = monotonic()
    sample_index = 0
    frame_index = 0
    while capture.grab():
        elapsed = frame_index / fps
        frame_index += 1
        if elapsed < sample_index * interval:
            continue
        sample_index = int(elapsed / interval) + 1
        ok, frame = capture.retrieve()
        if not ok or frame is None:
            LOGGER.warning("Video frame at %.2f seconds unavailable. Skipping this sample.", elapsed)
            continue
        sleep(max(0, clock_start + elapsed - monotonic()))
        yield started_at + timedelta(seconds=elapsed), frame
    if frame_index == 0:
        raise ValueError("the video contains no readable frames")


def live_observations(args):
    if not args.model.is_file():
        raise ValueError(f"model weights not found: {args.model}")
    is_webcam = args.source.isascii() and args.source.isdecimal()
    source = int(args.source) if is_webcam else args.source
    if not is_webcam and not Path(source).is_file():
        raise ValueError(f"video file not found: {source}")

    from .detector import Detector

    try:
        import cv2

        detector = Detector(args.model, args.confidence, args.seating_area, args.pose_hands)
    except ImportError as exc:
        raise RuntimeError("live mode requires python -m pip install -r camera/requirements.txt") from exc

    capture = cv2.VideoCapture(source)
    try:
        if not capture.isOpened():
            raise ValueError(f"could not open camera or video source: {source}")
        frames = (webcam_frames(capture, args.interval_seconds) if is_webcam else
                  video_frames(capture, capture.get(cv2.CAP_PROP_FPS), args.interval_seconds))
        for captured_at, frame in frames:
            people, hands = detector.count(frame)
            yield captured_at, people, hands
    finally:
        capture.release()


def observation_batches(observations, size):
    batch = []
    try:
        for observation in observations:
            batch.append(observation)
            if len(batch) == size:
                ready, batch = batch, []
                yield ready
    except (KeyboardInterrupt, OSError, RuntimeError, ValueError):
        if batch:
            yield batch
        raise
    if batch:
        yield batch


def main(argv=None):
    args = parse_args(argv)
    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    completed = failed = 0
    observations = replay_observations(args.input) if args.mode == "replay" else live_observations(args)
    try:
        if args.backend_url:
            output = CameraClient(args.backend_url, args.session_id)
            action = "sent"
        else:
            output = CameraFileWriter(args.session_id)
            LOGGER.info("Writing camera observations to %s", output.folder)
            action = "saved"
        for batch in observation_batches(observations, args.batch_size):
            try:
                output.send(batch)
            except DeliveryError as exc:
                LOGGER.warning("%s", exc)
                failed += len(batch)
                continue
            completed += len(batch)
            LOGGER.info("Batch of %d observations %s", len(batch), action)
        LOGGER.info("Finished: %d observations %s, %d with unconfirmed delivery", completed, action, failed)
        return int(failed > 0 or completed == 0)
    except (OSError, RuntimeError, ValueError) as exc:
        LOGGER.error("%s", exc)
        return 1
    except KeyboardInterrupt:
        LOGGER.info("Stopped: %d observations completed, %d with unconfirmed delivery", completed, failed)
        return 130
    finally:
        observations.close()


if __name__ == "__main__":
    raise SystemExit(main())
