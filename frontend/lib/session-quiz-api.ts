import { apiError } from "./workspace-api";

export async function forwardSessionQuiz(path: string, method: "GET" | "POST", body?: FormData | string) {
  const baseUrl = (process.env.TARKIZZ_QCM_API_BASE_URL?.trim() || "http://127.0.0.1:8000").replace(/\/+$/, "");
  const headers = new Headers({ Accept: "application/json" });
  if (typeof body === "string") headers.set("Content-Type", "application/json");

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      body,
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(body instanceof FormData ? 110_000 : 10_000),
    });
    const result: unknown = await response.json();
    if (!response.ok) {
      const message = result && typeof result === "object" && "error" in result && typeof result.error === "string"
        ? result.error : "The session backend could not complete the QCM request.";
      return apiError(response.status, "session_qcm_error", message);
    }
    return Response.json({ data: result }, { status: response.status, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return apiError(504, "session_qcm_timeout", "The session backend took too long to respond.");
    }
    return apiError(502, "session_backend_unavailable", "Could not reach the QCM backend. Check that the backend is running.");
  }
}
