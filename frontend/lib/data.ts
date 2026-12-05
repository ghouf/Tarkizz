import { classrooms, courseModules, students, teacher } from "./demo";
import { moduleCollectionPath, modulePath } from "./lectures";
import type { ClassDetail, Classroom, CourseModule, ModuleDetail, Student, Teacher } from "./types";

export const baseUrl = process.env.TARKIZZ_API_BASE_URL?.trim().replace(/\/+$/, "");

function read<T>(path: string): Promise<T>;
function read<T>(path: string, classroomLookup: true): Promise<T | null>;
async function read<T>(path: string, classroomLookup = false): Promise<T | null> {
  const response = await fetch(`${baseUrl}${path}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });

  if (classroomLookup && response.status === 404) return null;
  if (!response.ok) throw new Error(`Tarkizz API returned ${response.status} for ${path}`);

  const payload: { data?: T } = await response.json();
  if (payload?.data == null) throw new Error(`Tarkizz API returned no data for ${path}`);
  return payload.data;
}

export const getTeacher = async () => baseUrl ? read<Teacher>("/me") : teacher;
export const getClassrooms = async () => baseUrl ? read<Classroom[]>("/classes") : classrooms;
export const getStudents = async () => baseUrl ? read<Student[]>("/students") : students;

export async function getClassroom(id: string): Promise<ClassDetail | null> {
  if (baseUrl) return read<ClassDetail>(`/classes/${encodeURIComponent(id)}`, true);
  const classroom = classrooms.find((entry) => entry.id === id);
  return classroom ? { classroom, students: students.filter((student) => student.classroomIds.includes(id)) } : null;
}

export async function getModules(classId: string) {
  if (baseUrl) return read<CourseModule[]>(moduleCollectionPath(classId));
  return Object.hasOwn(courseModules, classId) ? courseModules[classId] : [];
}

export async function getModule(classId: string, moduleId: string): Promise<ModuleDetail | null> {
  if (baseUrl) return read<ModuleDetail>(modulePath(classId, moduleId), true);
  const module = (await getModules(classId)).find((entry) => entry.id === moduleId);
  return module ? { module, lectures: [] } : null;
}
