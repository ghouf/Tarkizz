import { maxLectureBytes, modulePath, validateLecture } from "@/lib/lectures";
import { apiError, forwardWorkspaceRequest, isWorkspaceWrite } from "@/lib/workspace-api";

type Context = { params: Promise<{ id: string; moduleId: string }> };

export async function POST(request: Request, { params }: Context) {
  if (!isWorkspaceWrite(request)) return apiError(403, "invalid_request", "Upload from the Tarkizz workspace.");
  const key = request.headers.get("Idempotency-Key");
  if (!key || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(key)) {
    return apiError(400, "invalid_upload_key", "Send a UUID in the Idempotency-Key header.");
  }
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    return apiError(415, "invalid_content_type", "Send the lecture as multipart form data.");
  }
  const contentLength = Number(request.headers.get("content-length"));
  if (contentLength > maxLectureBytes + 64 * 1024) {
    return apiError(413, "files_too_large", "Use 50 MiB or less for the combined attachments.");
  }

  let normalized: FormData;
  try {
    const lecture = validateLecture(await request.formData());
    normalized = new FormData();
    normalized.set("title", lecture.title);
    normalized.set("description", lecture.description);
    for (const { kind, file } of lecture.materials) normalized.set(kind, file);
  } catch (error) {
    return apiError(422, "invalid_lecture", error instanceof Error ? error.message : "Check the lecture details and files.");
  }

  const { id, moduleId } = await params;
  return forwardWorkspaceRequest(`${modulePath(id, moduleId)}/lectures`, "POST", { body: normalized, key });
}
