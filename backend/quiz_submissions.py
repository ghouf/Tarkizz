"""Quiz question and server-side grading logic. Question data is not bundled."""

import json
from datetime import datetime, timezone

from .runtime.storage import connect
from .sessions import require_student_check_in
from .validation import required_text, validate_shared_session


def get_quiz(quiz_id):
    with connect() as db:
        rows = db.execute(
            "SELECT question_id,prompt,choices_json,topic,slide_id FROM quiz_questions "
            "WHERE quiz_id=? ORDER BY question_id", (quiz_id,),
        ).fetchall()
    return [{"id": row["question_id"], "prompt": row["prompt"],
             "choices": json.loads(row["choices_json"]), "topic": row["topic"],
             "slideId": row["slide_id"]} for row in rows]


def submit_quiz(session_id, body):
    validate_shared_session(body, session_id)
    student_id = required_text(body, "studentId", 80)
    quiz_id = required_text(body, "quizId", 80)
    require_student_check_in(session_id, student_id)
    answers = body.get("answers")
    if not isinstance(answers, dict) or not answers:
        raise ValueError("answers must be a non-empty object keyed by question ID")
    with connect() as db:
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
            results.append({"questionId": question["question_id"], "topic": question["topic"],
                            "slideId": question["slide_id"], "answer": answer,
                            "correctAnswer": question["correct_answer"],
                            "isCorrect": answer == question["correct_answer"]})
        score = sum(result["isCorrect"] for result in results)
        submitted_at = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
        cursor = db.execute(
            "INSERT INTO quiz_submissions(session_id,student_id,quiz_id,answers_json,results_json,score,total,submitted_at) "
            "VALUES(?,?,?,?,?,?,?,?)",
            (session_id, student_id, quiz_id, json.dumps(answers), json.dumps(results),
             score, len(results), submitted_at),
        )
    return {"id": cursor.lastrowid, "sessionId": session_id, "studentId": student_id,
            "quizId": quiz_id, "score": score, "total": len(results),
            "results": results, "submittedAt": submitted_at}
