"use client";

import { Download, FileText, ListChecks } from "lucide-react";
import { useEffect, useState } from "react";
import type { DemoLecture } from "@/lib/demo-lectures";
import { materialFields, quizPending, readApiData } from "@/lib/lectures";
import type { Lecture, LectureMaterial, QuizJob } from "@/lib/types";

export type StoredLecture = Lecture & { files?: DemoLecture["files"] };

function downloadFile(file: File) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = file.name;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

function Material({ material, file }: { material: LectureMaterial; file?: File }) {
  const label = materialFields.find(({ kind }) => kind === material.kind)?.label;
  const content = <><FileText size={17} aria-hidden="true" /><span><small>{label}</small><strong>{material.filename}</strong></span></>;
  const icon = <Download size={15} aria-hidden="true" />;

  if (file) return <button type="button" className="lecture-file" onClick={() => downloadFile(file)}>{content}{icon}</button>;
  if (material.downloadUrl && /^https?:\/\//i.test(material.downloadUrl)) {
    return <a className="lecture-file" href={material.downloadUrl} target="_blank" rel="noreferrer">{content}{icon}</a>;
  }
  return <div className="lecture-file">{content}</div>;
}

export function LectureCard({ lecture, path, demo }: { lecture: StoredLecture; path: string; demo: boolean }) {
  const [quiz, setQuiz] = useState(lecture.qcm);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState("");
  const pending = quizPending(quiz);
  const quizLabel = requesting ? "Requesting…" : pending ? "Generating QCM…" : quiz?.status === "failed" ? "Retry QCM" : "Generate QCM";
  const sourcesAvailable = lecture.materials.some(({ kind }) => kind === "coursePdf" || kind === "presentation");
  const apiPath = `/api${path}/lectures/${encodeURIComponent(lecture.id)}/qcm`;

  useEffect(() => {
    if (demo || !quizPending(quiz) || message) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const job = await readApiData<QuizJob>(await fetch(apiPath, { signal: controller.signal, cache: "no-store" }));
        if (!controller.signal.aborted) setQuiz(job);
      } catch {
        if (!controller.signal.aborted) setMessage("Could not refresh the QCM status. Try checking again.");
      }
    }, 2500);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [apiPath, demo, message, quiz]);

  async function generateQuiz() {
    if (demo) {
      setMessage("Connect the Tarkizz backend to generate a QCM from this lecture.");
      return;
    }
    setRequesting(true);
    setMessage("");
    try {
      const response = await fetch(apiPath, { method: "POST", headers: { "X-Tarkizz-Request": "workspace" } });
      setQuiz(await readApiData<QuizJob>(response));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not request QCM generation.");
    } finally {
      setRequesting(false);
    }
  }

  return (
    <article className="lecture-card">
      <div className="lecture-card-header">
        <div>
          <h3>{lecture.title}</h3>
          <p><time dateTime={lecture.createdAt}>{new Date(lecture.createdAt).toLocaleDateString("en-GB", { dateStyle: "medium", timeZone: "UTC" })}</time>
            {" · "}{lecture.materials.length} {lecture.materials.length === 1 ? "file" : "files"}</p>
        </div>
        {quiz?.status !== "ready" && (
          <button type="button" className="secondary-button icon-button" aria-label={`${quizLabel} for ${lecture.title}`}
            onClick={generateQuiz} disabled={!sourcesAvailable || pending || requesting}>
            <ListChecks size={17} aria-hidden="true" />{quizLabel}
          </button>
        )}
      </div>
      {lecture.description && <p className="lecture-description">{lecture.description}</p>}
      <ul className="lecture-files" aria-label="Lecture files">
        {lecture.materials.map((material) => (
          <li key={material.kind}><Material material={material} file={lecture.files?.find(({ kind }) => kind === material.kind)?.file} /></li>
        ))}
      </ul>
      {!sourcesAvailable && <p className="file-hint">QCM generation requires a course PDF or presentation.</p>}
      {quiz?.status === "failed" && <p className="course-message error-message" role="status">{quiz.message}</p>}
      {message && (
        <div className="course-message">
          <p role="status">{message}</p>
          {pending && <button type="button" className="secondary-button" onClick={() => setMessage("")}>Check status</button>}
        </div>
      )}
      {quiz?.status === "ready" && (
        <details className="quiz-preview">
          <summary><ListChecks size={18} aria-hidden="true" />View QCM · {quiz.questions.length} {quiz.questions.length === 1 ? "question" : "questions"}</summary>
          <ol>
            {quiz.questions.map((question) => (
              <li key={question.id}><strong>{question.prompt}</strong>
                <ul>{question.choices.map((choice) => (
                  <li key={choice.id}>{choice.text}{choice.id === question.correctChoiceId && <span className="correct-choice">Correct answer</span>}</li>
                ))}</ul>
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}
