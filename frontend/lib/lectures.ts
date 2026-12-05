import type { MaterialKind, QuizJob } from "./types";

export const materialFields = [
  { kind: "coursePdf", label: "Course PDF", extensions: [".pdf"] },
  { kind: "presentation", label: "Presentation", extensions: [".pptx"] },
  { kind: "td", label: "TD worksheet", extensions: [".pdf", ".docx", ".pptx"] },
  { kind: "tp", label: "TP lab", extensions: [".pdf", ".docx", ".pptx"] },
] as const satisfies { kind: MaterialKind; label: string; extensions: readonly string[] }[];

export const lectureTitleLimit = 120;
export const lectureDescriptionLimit = 1000;
export const maxFileBytes = 20 * 1024 * 1024;
export const maxLectureBytes = 50 * 1024 * 1024;

export function moduleCollectionPath(classId: string) {
  return `/classes/${encodeURIComponent(classId)}/modules`;
}

export function modulePath(classId: string, moduleId: string) {
  return `${moduleCollectionPath(classId)}/${encodeURIComponent(moduleId)}`;
}

export function quizPending(job: QuizJob | null) {
  return job?.status === "queued" || job?.status === "processing";
}

export async function readApiData<T>(response: Response): Promise<T> {
  const result: { data?: T; error?: { message?: string } } | null = await response.json().catch(() => null);
  if (!response.ok || result?.data == null) {
    throw new Error(result?.error?.message ?? "The request could not be completed. Try again.");
  }
  return result.data;
}

export function validateLecture(form: FormData) {
  const title = form.get("title");
  const description = form.get("description");
  if (typeof title !== "string" || !title.trim() || title.trim().length > lectureTitleLimit) {
    throw new Error(`Enter a lecture title between 1 and ${lectureTitleLimit} characters.`);
  }
  if (description !== null && (typeof description !== "string" || description.trim().length > lectureDescriptionLimit)) {
    throw new Error(`Keep the description under ${lectureDescriptionLimit} characters.`);
  }

  const materials = materialFields.flatMap(({ kind, label, extensions }) => {
    const entries = form.getAll(kind);
    if (entries.length === 0) return [];
    const [file] = entries;
    if (entries.length !== 1 || typeof file === "string") throw new Error(`Select one file for ${label}.`);
    if (!file.name && file.size === 0) return [];
    if (!extensions.some((extension) => file.name.toLowerCase().endsWith(extension))) {
      throw new Error(`${label} accepts ${extensions.join(", ")} files.`);
    }
    if (!file.size || file.size > maxFileBytes) {
      throw new Error(`${label} must be a non-empty file of 20 MiB or less.`);
    }
    return [{ kind, file }];
  });

  if (!materials.length) throw new Error("Attach at least one file.");
  if (materials.reduce((total, { file }) => total + file.size, 0) > maxLectureBytes) {
    throw new Error("Use 50 MiB or less for the combined attachments.");
  }
  return { title: title.trim(), description: description?.trim() ?? "", materials };
}
