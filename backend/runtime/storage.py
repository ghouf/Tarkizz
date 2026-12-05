"""SQLite connection and schema management. No demo records are seeded."""

import sqlite3

from .config import DATABASE_PATH


def connect():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DATABASE_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def initialize_storage():
    with connect() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS camera_events (
            id INTEGER PRIMARY KEY, session_id TEXT NOT NULL, timestamp TEXT NOT NULL,
            people_visible INTEGER NOT NULL, hands_raised INTEGER
        );
        CREATE TABLE IF NOT EXISTS camera_file_imports (
            session_id TEXT NOT NULL, filename TEXT NOT NULL,
            PRIMARY KEY (session_id, filename)
        );
        CREATE TABLE IF NOT EXISTS sessions (
            session_id TEXT PRIMARY KEY, created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS slide_events (
            id INTEGER PRIMARY KEY, session_id TEXT NOT NULL, timestamp TEXT NOT NULL,
            slide_id TEXT NOT NULL, title TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS check_ins (
            id INTEGER PRIMARY KEY, session_id TEXT NOT NULL, student_id TEXT NOT NULL,
            checked_in_at TEXT NOT NULL, UNIQUE(session_id, student_id)
        );
        CREATE TABLE IF NOT EXISTS quiz_questions (
            quiz_id TEXT NOT NULL, question_id TEXT NOT NULL, prompt TEXT NOT NULL,
            choices_json TEXT NOT NULL, correct_answer TEXT NOT NULL,
            topic TEXT NOT NULL, slide_id TEXT,
            PRIMARY KEY (quiz_id, question_id)
        );
        CREATE TABLE IF NOT EXISTS session_quizzes (
            id INTEGER PRIMARY KEY,
            session_id TEXT NOT NULL REFERENCES sessions(session_id),
            quiz_id TEXT NOT NULL UNIQUE
        );
        CREATE INDEX IF NOT EXISTS session_quizzes_by_session ON session_quizzes(session_id, id);
        CREATE TABLE IF NOT EXISTS quiz_submissions (
            id INTEGER PRIMARY KEY, session_id TEXT NOT NULL, student_id TEXT NOT NULL,
            quiz_id TEXT NOT NULL, answers_json TEXT NOT NULL, results_json TEXT NOT NULL,
            score INTEGER NOT NULL, total INTEGER NOT NULL, submitted_at TEXT NOT NULL,
            UNIQUE(session_id, student_id, quiz_id)
        );
        """)
