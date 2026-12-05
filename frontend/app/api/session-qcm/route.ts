import { forwardSessionQuiz } from "@/lib/session-quiz-api";
import { apiError, isWorkspaceWrite } from "@/lib/workspace-api";

export function POST(request: Request) {
  if (!isWorkspaceWrite(request)) return apiError(403, "invalid_request", "Create a QCM session from the Tarkizz workspace.");
  return forwardSessionQuiz("/sessions", "POST", "{}");
}
