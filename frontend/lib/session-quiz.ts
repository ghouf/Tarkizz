import { readApiData } from "./lectures";
import type { QuizJob } from "./types";

export const maxSessionQuizBytes = 16 * 1024 * 1024;
const uploadAllowance = 16 * 1024;

export function sessionQuizFileError(file: File) {
  if (!file.name.toLowerCase().endsWith(".pdf") || !file.size) return "Choose a non-empty course PDF.";
  if (file.size > maxSessionQuizBytes - uploadAllowance) return "Choose a smaller course PDF. The full QCM upload must fit within 16 MiB.";
  return null;
}

type SessionQuiz = {
  quizId: string | null;
  questions: { id: string; prompt: string; choices: string[] }[];
};

export async function generateSessionQuiz(
  pdf: File,
  sessionId: string | undefined,
  onSession: (id: string) => Promise<void>,
): Promise<Extract<QuizJob, { status: "ready" }>> {
  const error = sessionQuizFileError(pdf);
  if (error) throw new Error(error);

  const headers = { "X-Tarkizz-Request": "workspace" };
  const existing = Boolean(sessionId);
  if (!sessionId) {
    const session = await readApiData<{ sessionId: string }>(await fetch("/api/session-qcm", { method: "POST", headers }));
    sessionId = session.sessionId;
    await onSession(sessionId);
  }
  const url = `/api/session-qcm/${encodeURIComponent(sessionId)}`;
  const readQuiz = async () => readApiData<SessionQuiz>(await fetch(url, { cache: "no-store" }));
  let quiz = existing ? await readQuiz() : null;

  if (!quiz?.quizId || quiz.quizId === "qcm-01") {
    const body = new FormData();
    body.append("pdfs", pdf);
    const generated = await readApiData<{ quizId: string }>(await fetch(url, { method: "POST", headers, body }));
    quiz = await readQuiz();
    if (quiz.quizId !== generated.quizId) throw new Error("The published QCM changed. Open the latest quiz again.");
  }
  if (!quiz.quizId) throw new Error("The session has no published QCM yet.");
  return {
    id: quiz.quizId,
    status: "ready",
    questions: quiz.questions.map(({ id, prompt, choices }) => ({
      id,
      prompt,
      choices: choices.map((choice, index) => ({ id: String(index), text: choice })),
    })),
  };
}
