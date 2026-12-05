"""Quiz performance KPI calculations from server-graded submissions."""


def calculate_quiz_kpis(submissions):
    """Summarize scores and topic misses without needing or exposing an answer key."""
    if not submissions:
        return {"submissionCount": 0, "averageScorePercent": None, "topics": []}
    percentages = [submission["score"] / submission["total"] * 100
                   for submission in submissions if submission.get("total", 0) > 0]
    by_topic = {}
    for submission in submissions:
        for answer in submission.get("results", []):
            topic = answer.get("topic")
            if not topic:
                continue
            stats = by_topic.setdefault(topic, {"topic": topic, "studentsMissed": set(),
                "questionsAnswered": 0, "questionsMissed": 0, "slideIds": set()})
            stats["questionsAnswered"] += 1
            if answer.get("slideId"):
                stats["slideIds"].add(answer["slideId"])
            if answer.get("isCorrect") is False:
                stats["studentsMissed"].add(submission.get("studentId"))
                stats["questionsMissed"] += 1
    topics = [{"topic": item["topic"], "studentsMissed": len(item["studentsMissed"]),
               "questionsAnswered": item["questionsAnswered"],
               "questionsMissed": item["questionsMissed"],
               "slideIds": sorted(item["slideIds"])} for item in by_topic.values()]
    topics.sort(key=lambda item: (-item["studentsMissed"], item["topic"]))
    return {"submissionCount": len(submissions),
            "averageScorePercent": round(sum(percentages) / len(percentages), 2) if percentages else None,
            "topics": topics}
