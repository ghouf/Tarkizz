export type Teacher = {
  id: string;
  name: string;
  email: string;
  role: "teacher";
  institution: string;
};

export type Classroom = {
  id: string;
  code: string;
  subject: string;
  description: string;
  term: string;
  status: "active" | "archived";
  theme: "green" | "blue" | "purple" | "amber";
  studentCount: number;
  sessionCount: number;
  meeting: { weekday: number; localTime: string; timeZone: string; room: string } | null;
};

export type Student = {
  id: string;
  name: string;
  email: string;
  classroomIds: string[];
};

export type ClassDetail = { classroom: Classroom; students: Student[] };

export type CourseModule = {
  id: string;
  title: string;
  description: string;
  theme: Classroom["theme"];
};

export type MaterialKind = "coursePdf" | "presentation" | "td" | "tp";

export type LectureMaterial = {
  kind: MaterialKind;
  filename: string;
  sizeBytes: number;
  downloadUrl?: string;
};

export type QuizQuestion = {
  id: string;
  prompt: string;
  choices: { id: string; text: string }[];
  correctChoiceId?: string;
};

export type QuizJob =
  | { id: string; status: "queued" | "processing" }
  | { id: string; status: "ready"; questions: QuizQuestion[] }
  | { id: string; status: "failed"; message: string };

export type Lecture = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
  materials: LectureMaterial[];
  qcm: QuizJob | null;
};

export type ModuleDetail = { module: CourseModule; lectures: Lecture[] };
