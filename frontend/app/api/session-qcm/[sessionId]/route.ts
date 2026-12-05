import { maxSessionQuizBytes, sessionQuizFileError } from "@/lib/session-quiz";
import { forwardSessionQuiz } from "@/lib/session-quiz-api";
import { apiError, isWorkspaceWrite } from "@/lib/workspace-api";

type Context = { params: Promise<{ sessionId: string }> };

function quizPath(sessionId: string) {
  return /^[a-zA-Z0-9_-]+$/.test(sessionId) ? `/sessions/${sessionId}/quiz` : null;
}

export async function GET(_request: Request, { params }: Context) {
  const path = quizPath((await params).sessionId);
  if (!path) return apiError(400, "invalid_session", "Use a valid QCM session ID.");
  return forwardSessionQuiz(path, "GET");
}

export async function POST(request: Request, { params }: Context) {
  if (!isWorkspaceWrite(request)) return apiError(403, "invalid_request", "Generate QCMs from the Tarkizz workspace.");
  const path = quizPath((await params).sessionId);
  if (!path) return apiError(400, "invalid_session", "Use a valid QCM session ID.");
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    return apiError(415, "invalid_content_type", "Send the course PDF as multipart form data.");
  }
  if (Number(request.headers.get("content-length")) > maxSessionQuizBytes) {
    return apiError(413, "pdf_too_large", "The full QCM upload must fit within 16 MiB.");
  }

  let files: FormDataEntryValue[];
  try {
    files = (await request.formData()).getAll("pdfs");
  } catch {
    return apiError(400, "invalid_upload", "Could not read the course PDF upload.");
  }
  const [pdf] = files;
  if (files.length !== 1 || typeof pdf === "string") return apiError(422, "missing_pdf", "Attach one course PDF.");
  const error = sessionQuizFileError(pdf);
  if (error) return apiError(422, "invalid_pdf", error);
  if (await pdf.slice(0, 5).text() !== "%PDF-") return apiError(422, "invalid_pdf", "The uploaded file must be a PDF.");

  const form = new FormData();
  form.append("pdfs", pdf);
  return forwardSessionQuiz(path, "POST", form);
}
