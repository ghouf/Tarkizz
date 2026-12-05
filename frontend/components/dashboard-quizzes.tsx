"use client";

import { ListChecks } from "lucide-react";
import { useEffect, useState } from "react";
import { loadDemoQuizzes } from "@/lib/demo-lectures";
import { QuizDialog } from "./quiz-dialog";

type DashboardQuiz = Awaited<ReturnType<typeof loadDemoQuizzes>>[number];

export function DashboardQuizzes() {
  const [quizzes, setQuizzes] = useState<DashboardQuiz[] | null>(null);
  const [selected, setSelected] = useState<DashboardQuiz | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    loadDemoQuizzes().then(
      (quizzes) => { if (!cancelled) setQuizzes(quizzes); },
      () => { if (!cancelled) setError("Could not load the QCMs saved in this browser."); },
    );
    return () => { cancelled = true; };
  }, []);

  return (
    <section className="schedule" aria-labelledby="dashboard-qcms">
      <h2 id="dashboard-qcms">Published QCMs</h2>
      {error ? <p className="file-hint" role="alert">{error}</p> : quizzes === null ? (
        <p className="file-hint" role="status">Loading QCMs…</p>
      ) : quizzes.length === 0 ? (
        <p className="file-hint">Generate a QCM from a lecture to open it here.</p>
      ) : (
        quizzes.map((entry) => (
          <div className="schedule-row quiz-dashboard-row" key={entry.id}>
            <span><strong>{entry.title}</strong><small>{entry.qcm.questions.length} {entry.qcm.questions.length === 1 ? "question" : "questions"}</small></span>
            <button type="button" className="secondary-button icon-button" onClick={() => setSelected(entry)} aria-label={`View QCM for ${entry.title}`}>
              <ListChecks size={17} aria-hidden="true" />View QCM
            </button>
          </div>
        ))
      )}
      {selected && <QuizDialog title={selected.title} quiz={selected.qcm} sessionId={selected.sessionId} onClose={() => setSelected(null)} />}
    </section>
  );
}
