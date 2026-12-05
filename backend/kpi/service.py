"""Combine per-data-source KPI functions into the session dashboard output."""

from .attendance_kpis import calculate_attendance_kpis
from .camera_kpis import calculate_camera_kpis
from .quiz_kpis import calculate_quiz_kpis
from .slide_kpis import calculate_slide_kpis


def calculate_session_kpis(camera_events, slide_events, check_ins, quiz_submissions, roster=None):
    return {
        "camera": calculate_camera_kpis(camera_events),
        "slides": calculate_slide_kpis(slide_events),
        "attendance": calculate_attendance_kpis(check_ins, roster),
        "quiz": calculate_quiz_kpis(quiz_submissions),
    }
