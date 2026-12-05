"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { QuizJob } from "@/lib/types";

export function QuizDialog({ title, quiz, sessionId, onClose }: {
  title: string;
  quiz: Extract<QuizJob, { status: "ready" }>;
  sessionId?: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useId();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog ref={dialog} className="lecture-dialog" aria-labelledby={heading} onClose={onClose}>
      <div className="dialog-heading">
        <div><h2 id={heading}>{title} QCM</h2><p>{quiz.questions.length} {quiz.questions.length === 1 ? "question" : "questions"}</p></div>
        <button type="button" className="quiet-icon" aria-label="Close quiz" onClick={() => dialog.current?.close()}><X size={20} /></button>
      </div>
      <div className="quiz-preview">
        {sessionId && <p className="file-hint">Published session <code>{sessionId}</code></p>}
        <ol>
          {quiz.questions.map((question) => (
            <li key={question.id}><strong>{question.prompt}</strong>
              <ul>{question.choices.map((choice) => (
                <li key={choice.id}>{choice.text}{choice.id === question.correctChoiceId && <span className="correct-choice">Correct answer</span>}</li>
              ))}</ul>
            </li>
          ))}
        </ol>
      </div>
    </dialog>
  );
}
