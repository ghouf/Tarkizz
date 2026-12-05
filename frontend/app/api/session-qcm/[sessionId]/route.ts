import { maxSessionQuizBytes, sessionQuizSourceError } from "@/lib/session-quiz";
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
    return apiError(415, "invalid_content_type", "Send the course files as multipart form data.");
  }
  if (Number(request.headers.get("content-length")) > maxSessionQuizBytes) {
    return apiError(413, "pdf_too_large", "The full QCM upload must fit within 16 MiB.");
  }

  let upload: FormData;
  try {
    upload = await request.formData();
  } catch {
    return apiError(400, "invalid_upload", "Could not read the course files.");
  }
  const pdfs = upload.getAll("pdfs");
  const slides = upload.getAll("presentation");
  const [coursePdf] = pdfs;
  const [presentation] = slides;
  if (pdfs.length > 1 || slides.length > 1 || typeof coursePdf === "string" || typeof presentation === "string") {
    return apiError(422, "invalid_materials", "Attach up to one course PDF and one PPTX presentation.");
  }
  const error = sessionQuizSourceError({ coursePdf, presentation });
  if (error) return apiError(422, "invalid_materials", error);
  if (coursePdf && await coursePdf.slice(0, 5).text() !== "%PDF-") {
    return apiError(422, "invalid_pdf", "The uploaded course file must be a PDF.");
  }

  const form = new FormData();
  if (coursePdf) form.append("pdfs", coursePdf);
  if (presentation) form.append("presentation", presentation);
  return forwardSessionQuiz(path, "POST", form);
}
