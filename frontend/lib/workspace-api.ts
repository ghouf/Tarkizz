import { baseUrl } from "./data";

export function apiError(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export function isWorkspaceWrite(request: Request) {
  return request.headers.get("X-Tarkizz-Request") === "workspace";
}

export async function forwardWorkspaceRequest(path: string, method: "GET" | "POST", upload?: { body: FormData; key: string }) {
  if (!baseUrl) return apiError(503, "backend_unconfigured", "Connect the Tarkizz backend to use this action.");

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      body: upload?.body,
      headers: upload ? { Accept: "application/json", "Idempotency-Key": upload.key } : { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(upload ? 60_000 : 10_000),
    });
    if (response.status >= 500 || !response.headers.get("content-type")?.includes("application/json")) {
      return apiError(502, "backend_error", "The Tarkizz backend could not complete this request.");
    }
    return new Response(response.body, {
      status: response.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return apiError(504, "backend_timeout", "The backend took too long to respond.");
    }
    return apiError(502, "backend_unavailable", "Could not reach the Tarkizz backend.");
  }
}
