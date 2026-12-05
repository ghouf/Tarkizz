"""Read published quizzes and return topic feedback from graded submissions."""

import json
from contextlib import closing
from datetime import datetime, timezone

from .runtime.storage import connect
from .validation import required_text, validate_shared_session

LEGACY_QUIZ_ID = "qcm-01"


def get_session_quiz(session_id):
    with closing(connect()) as db:
        latest = db.execute(
            "SELECT quiz_id FROM session_quizzes WHERE session_id=? ORDER BY id DESC LIMIT 1", (session_id,),
        ).fetchone()
    quiz_id = latest["quiz_id"] if latest else LEGACY_QUIZ_ID
    questions = get_quiz(quiz_id)
    return {"sessionId": session_id, "quizId": quiz_id if questions else None, "questions": questions}


def get_quiz(quiz_id):
    with closing(connect()) as db:
        rows = db.execute(
            "SELECT question_id,prompt,choices_json,topic,slide_id FROM quiz_questions "
            "WHERE quiz_id=? ORDER BY question_id", (quiz_id,),
        ).fetchall()
    return [{"id": row["question_id"], "prompt": row["prompt"],
             "choices": json.loads(row["choices_json"]), "topic": row["topic"],
             "slideId": row["slide_id"]} for row in rows]


def weak_points(results):
    topics = {}
    for result in results:
        if not result["isCorrect"]:
            topic = result["topic"]
            topics.setdefault(topic.casefold(), topic)
    return list(topics.values())


def submit_quiz(session_id, body):
    validate_shared_session(body, session_id)
    student_id = required_text(body, "studentId", 80)
    quiz_id = required_text(body, "quizId", 80)
    answers = body.get("answers")
    if not isinstance(answers, dict) or not answers:
        raise ValueError("answers must be a non-empty object keyed by question ID")
    with closing(connect()) as db, db:
        published = db.execute("SELECT session_id FROM session_quizzes WHERE quiz_id=?", (quiz_id,)).fetchone()
        if published and published["session_id"] != session_id:
            raise LookupError("quiz does not belong to this session")
        questions = db.execute(
            "SELECT question_id,choices_json,correct_answer,topic,slide_id FROM quiz_questions "
            "WHERE quiz_id=? ORDER BY question_id", (quiz_id,),
        ).fetchall()
        if not questions:
            raise RuntimeError("quiz data has not been added yet")
        expected = {row["question_id"] for row in questions}
        if set(answers) != expected:
            raise ValueError("answers must contain exactly the question IDs for this quiz")
        results = []
        for question in questions:
            choices = json.loads(question["choices_json"])
            answer = answers[question["question_id"]]
            if not isinstance(answer, str) or answer not in choices:
                raise ValueError(f"invalid answer for {question['question_id']}")
            results.append({"topic": question["topic"], "slideId": question["slide_id"],
                            "isCorrect": answer == question["correct_answer"]})
        score = sum(result["isCorrect"] for result in results)
        submitted_at = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
        db.execute(
            "INSERT INTO quiz_submissions(session_id,student_id,quiz_id,answers_json,results_json,score,total,submitted_at) "
            "VALUES(?,?,?,?,?,?,?,?)",
            (session_id, student_id, quiz_id, json.dumps(answers), json.dumps(results),
             score, len(results), submitted_at),
        )
    return {"weakPoints": weak_points(results)}
