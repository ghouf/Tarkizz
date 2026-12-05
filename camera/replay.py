"""Read and time saved aggregate classroom observations."""

import json
from datetime import datetime, timezone
from time import monotonic, sleep


def read_observations(path):
    observations = []
    with path.open(encoding="utf-8-sig") as source:
        for line_number, line in enumerate(source, start=1):
            if not line.strip():
                continue
            try:
                event = json.loads(line)
                if not isinstance(event, dict):
                    raise ValueError("expected a JSON object")
                timestamp = datetime.fromisoformat(event["timestamp"].replace("Z", "+00:00"))
                if timestamp.utcoffset() is None:
                    raise ValueError("timestamp must include a timezone")
                people = event["peopleVisible"]
                hands = event.get("handsRaised")
                if type(people) is not int or people < 0:
                    raise ValueError("peopleVisible must be a non-negative integer")
                if hands is not None and (type(hands) is not int or not 0 <= hands <= people):
                    raise ValueError("handsRaised must be null or a count from 0 to peopleVisible")
                observations.append((timestamp, people, hands))
            except (AttributeError, KeyError, TypeError, ValueError) as exc:
                raise ValueError(f"{path}:{line_number}: invalid observation ({exc})") from exc
    if not observations:
        raise ValueError(f"{path}: no observations to replay")
    return sorted(observations, key=lambda observation: observation[0])


def replay_observations(path):
    observations = read_observations(path)
    original_start = observations[0][0]
    replay_start = datetime.now(timezone.utc)
    clock_start = monotonic()
    for timestamp, people, hands in observations:
        offset = timestamp - original_start
        sleep(max(0, clock_start + offset.total_seconds() - monotonic()))
        yield replay_start + offset, people, hands
