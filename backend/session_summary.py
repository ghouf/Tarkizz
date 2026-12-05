"""Dashboard session summary endpoint logic."""

import json

from .runtime.storage import connect
from .kpi.service import calculate_session_kpis


def get_session_summary(session_id):
    with connect() as db:
        camera = [dict(row) for row in db.execute(
            "SELECT id,timestamp,people_visible AS peopleVisible,hands_raised AS handsRaised "
            "FROM camera_events WHERE session_id=? ORDER BY timestamp,id", (session_id,))]
        slides = [dict(row) for row in db.execute(
            "SELECT id,timestamp,slide_id AS slideId,title FROM slide_events "
            "WHERE session_id=? ORDER BY timestamp,id", (session_id,))]
        checkins = [dict(row) for row in db.execute(
            "SELECT student_id AS studentId,checked_in_at AS checkedInAt FROM check_ins "
            "WHERE session_id=? ORDER BY checked_in_at", (session_id,))]
        raw_submissions = [dict(row) for row in db.execute(
            "SELECT student_id AS studentId,quiz_id AS quizId,score,total,submitted_at AS submittedAt,results_json "
            "FROM quiz_submissions WHERE session_id=? ORDER BY submitted_at", (session_id,))]

    submissions = []
    for row in raw_submissions:
        row["results"] = json.loads(row.pop("results_json"))
        submissions.append(row)
    checkin_by_student = {row["studentId"]: row for row in checkins}
    quiz_by_student = {row["studentId"]: row for row in submissions}
    roster_ids = sorted(set(checkin_by_student) | set(quiz_by_student))
    roster = [{"studentId": student_id, "present": student_id in checkin_by_student,
               "checkedInAt": checkin_by_student.get(student_id, {}).get("checkedInAt"),
               "quiz": quiz_by_student.get(student_id)} for student_id in roster_ids]
    topic_stats = {}
    for submission in submissions:
        for result in submission["results"]:
            stat = topic_stats.setdefault(result["topic"], {"topic": result["topic"],
                "studentsMissed": set(), "questionsMissed": 0, "questionsAnswered": 0,
                "slideIds": set()})
            stat["questionsAnswered"] += 1
            if result.get("slideId"):
                stat["slideIds"].add(result["slideId"])
            if not result["isCorrect"]:
                stat["studentsMissed"].add(submission["studentId"])
                stat["questionsMissed"] += 1
    topics = [{**stat, "studentsMissed": len(stat["studentsMissed"]),
               "slideIds": sorted(stat["slideIds"])} for stat in topic_stats.values()]
    # Roster size/attendance rate require the team's roster data and are deliberately not guessed.
    kpis = calculate_session_kpis(camera, slides, checkins, submissions)
    return {"sessionId": session_id, "cameraEvents": camera, "slideEvents": slides,
            "checkIns": checkins, "attendance": {"present": len(checkins),
            "rosterSize": None, "rate": None}, "roster": roster,
            "quizSubmissions": submissions, "quiz": {"submissions": len(submissions),
            "topics": topics}, "kpis": kpis}
