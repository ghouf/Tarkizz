import { modulePath } from "@/lib/lectures";
import { apiError, forwardWorkspaceRequest, isWorkspaceWrite } from "@/lib/workspace-api";

type Context = { params: Promise<{ id: string; moduleId: string; lectureId: string }> };

async function qcmPath(params: Context["params"]) {
  const { id, moduleId, lectureId } = await params;
  return `${modulePath(id, moduleId)}/lectures/${encodeURIComponent(lectureId)}/qcm`;
}

export async function GET(_request: Request, { params }: Context) {
  return forwardWorkspaceRequest(await qcmPath(params), "GET");
}

export async function POST(request: Request, { params }: Context) {
  if (!isWorkspaceWrite(request)) return apiError(403, "invalid_request", "Request QCM generation from the Tarkizz workspace.");
  return forwardWorkspaceRequest(await qcmPath(params), "POST");
}
