"""Slide visit and timing KPI calculations."""

from datetime import datetime


def _parse_timestamp(value):
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except (AttributeError, ValueError):
        return None


def calculate_slide_kpis(slide_events):
    """Count slide transitions and calculate durations for visits with an end event."""
    ordered = sorted(slide_events, key=lambda event: event.get("timestamp", ""))
    durations = []
    for current, following in zip(ordered, ordered[1:]):
        start = _parse_timestamp(current.get("timestamp"))
        end = _parse_timestamp(following.get("timestamp"))
        if start is not None and end is not None and end >= start:
            durations.append({"slideId": current.get("slideId"),
                              "title": current.get("title"),
                              "durationSeconds": int((end - start).total_seconds())})
    seconds_by_slide = {}
    for visit in durations:
        slide_id = visit["slideId"]
        seconds_by_slide[slide_id] = seconds_by_slide.get(slide_id, 0) + visit["durationSeconds"]
    return {
        "transitionCount": len(ordered),
        "uniqueSlideCount": len({event.get("slideId") for event in ordered if event.get("slideId")}),
        "completedVisitCount": len(durations),
        "visitDurations": durations,
        "secondsBySlide": seconds_by_slide,
    }
