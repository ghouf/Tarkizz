"""Quiz performance KPI calculations from server-graded submissions."""


def calculate_quiz_kpis(submissions):
    """Summarize topic misses across submissions."""
    by_topic = {}
    for submission in submissions:
        for answer in submission.get("results", []):
            topic = answer.get("topic")
            if not topic:
                continue
            stats = by_topic.setdefault(topic.casefold(), {"topic": topic, "studentsMissed": set(),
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
    return {"submissionCount": len(submissions), "topics": topics}
