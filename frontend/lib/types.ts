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
