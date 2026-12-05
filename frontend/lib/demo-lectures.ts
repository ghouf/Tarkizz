import type { Lecture, MaterialKind, QuizJob } from "./types";
import { hasOutdatedQuizSources, sessionQuizSourceVersion } from "./session-quiz";

export type DemoLecture = Lecture & {
  moduleKey: string;
  sessionId?: string;
  qcmSourceVersion?: number;
  files: { kind: MaterialKind; file: File }[];
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("tarkizz-coursework", 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore("lectures", { keyPath: "id" });
      store.createIndex("moduleKey", "moduleKey");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transact<T>(
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction("lectures", mode);
      const request = operation(transaction.objectStore("lectures"));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(request.error ?? transaction.error);
    });
  } finally {
    database.close();
  }
}

export async function loadDemoLectures(moduleKey: string): Promise<DemoLecture[]> {
  const lectures: DemoLecture[] = await transact("readonly", (store) => store.index("moduleKey").getAll(moduleKey));
  return lectures.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function loadDemoQuizzes() {
  const lectures: DemoLecture[] = await transact("readonly", (store) => store.getAll());
  return lectures.flatMap(({ id, title, qcm, sessionId, createdAt, ...lecture }) =>
    qcm?.status === "ready" && !hasOutdatedQuizSources(lecture) ? [{ id, title, qcm, sessionId, createdAt }] : [],
  ).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function saveDemoLecture(lecture: DemoLecture) {
  await transact("readwrite", (store) => store.add(lecture));
}

export async function saveDemoQuiz(lectureId: string, sessionId: string, qcm: QuizJob | null) {
  await transact("readwrite", (store) => {
    const request = store.get(lectureId);
    request.onsuccess = () => {
      if (!request.result) {
        store.transaction.abort();
        return;
      }
      store.put({ ...request.result, sessionId, qcm, qcmSourceVersion: sessionQuizSourceVersion });
    };
    return request;
  });
}
