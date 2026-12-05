import { readApiData } from "./lectures";
import type { Lecture, QuizJob } from "./types";

export const maxSessionQuizBytes = 16 * 1024 * 1024;
export const sessionQuizSourceVersion = 2;
const uploadAllowance = 16 * 1024;

type SessionQuizSources = { coursePdf?: File; presentation?: File };

export function sessionQuizSourceError({ coursePdf, presentation }: SessionQuizSources) {
  if (!coursePdf && !presentation) return "Attach a course PDF or a PPTX presentation.";
  if (coursePdf && (!coursePdf.name.toLowerCase().endsWith(".pdf") || !coursePdf.size)) return "Choose a non-empty course PDF.";
  if (presentation && (!presentation.name.toLowerCase().endsWith(".pptx") || !presentation.size)) return "Choose a non-empty PPTX presentation.";
  if ((coursePdf?.size ?? 0) + (presentation?.size ?? 0) > maxSessionQuizBytes - uploadAllowance) {
    return "Choose smaller files. The combined QCM upload must fit within 16 MiB.";
  }
  return null;
}

export function hasOutdatedQuizSources(lecture: Pick<Lecture, "materials"> & { qcmSourceVersion?: number }) {
  return lecture.qcmSourceVersion !== sessionQuizSourceVersion && lecture.materials.some(({ kind }) => kind === "presentation");
}

type SessionQuiz = {
  quizId: string | null;
  questions: { id: string; prompt: string; choices: string[] }[];
};

export async function generateSessionQuiz(
  sources: SessionQuizSources,
  sessionId: string | undefined,
  onSession: (id: string) => Promise<void>,
): Promise<Extract<QuizJob, { status: "ready" }>> {
  const error = sessionQuizSourceError(sources);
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
    if (sources.coursePdf) body.append("pdfs", sources.coursePdf);
    if (sources.presentation) body.append("presentation", sources.presentation);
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
