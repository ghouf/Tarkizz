"""Camera signal KPI calculations."""


def calculate_camera_kpis(camera_events):
    """Summarize measured people counts without inventing missing observations."""
    counts = [event["peopleVisible"] for event in camera_events
              if isinstance(event.get("peopleVisible"), int)
              and not isinstance(event.get("peopleVisible"), bool)]
    hand_counts = [event["handsRaised"] for event in camera_events
                   if isinstance(event.get("handsRaised"), int)
                   and not isinstance(event.get("handsRaised"), bool)]
    return {
        "eventCount": len(camera_events),
        "peopleCountSamples": len(counts),
        "averagePeopleVisible": round(sum(counts) / len(counts), 2) if counts else None,
        "maximumPeopleVisible": max(counts) if counts else None,
        "handsRaisedSamples": len(hand_counts),
        "averageHandsRaised": round(sum(hand_counts) / len(hand_counts), 2) if hand_counts else None,
    }
