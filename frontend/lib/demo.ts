import type { Classroom, CourseModule, Student, Teacher } from "./types";

export const teacher: Teacher = {
  id: "demo-teacher",
  name: "Amine El Mansouri",
  email: "amine@example.test",
  role: "teacher",
  institution: "ENSA",
};

const sections = [
  { id: "api-1", code: "API-1", subject: "Algorithms & Programming", description: "Problem solving, control structures, and an introduction to algorithms.", theme: "green", studentCount: 32, sessionCount: 8, weekday: 1, localTime: "09:00", room: "B204" },
  { id: "api-2", code: "API-2", subject: "Data Structures", description: "Explore arrays, stacks, queues, and trees through hands-on programming.", theme: "blue", studentCount: 28, sessionCount: 6, weekday: 2, localTime: "10:30", room: "B106" },
  { id: "gi-1", code: "GI-1", subject: "Web Development", description: "Build accessible web interfaces and learn the foundations of the web.", theme: "purple", studentCount: 26, sessionCount: 5, weekday: 4, localTime: "14:00", room: "Lab 02" },
  { id: "gi-2", code: "GI-2", subject: "Database Systems", description: "Model relational data, write SQL queries, and design a database schema.", theme: "amber", studentCount: 24, sessionCount: 7, weekday: 5, localTime: "11:00", room: "A103" },
] as const;

export const classrooms: Classroom[] = sections.map(({ weekday, localTime, room, ...section }) => ({
  ...section,
  term: "Fall 2026",
  status: "active",
  meeting: { weekday, localTime, room, timeZone: "Africa/Casablanca" },
}));

const firstNames = ["Lina", "Youssef", "Salma", "Adam", "Nour", "Imane", "Bilal", "Aya", "Sami", "Meryem"];
const surnames = ["Amrani", "Bennani", "Fassi", "Idrissi", "Alaoui", "Naciri", "Tazi", "Ziani", "Chafik", "Merzouki", "Rami"];

export const students: Student[] = classrooms.flatMap((classroom, classIndex) => {
  const offset = classrooms.slice(0, classIndex).reduce((total, entry) => total + entry.studentCount, 0);
  return Array.from({ length: classroom.studentCount }, (_, index) => {
    const number = offset + index;
    const firstName = firstNames[number % firstNames.length];
    const surname = surnames[Math.floor(number / firstNames.length)];
    return {
      id: `STU-${String(number + 1).padStart(3, "0")}`,
      name: `${firstName} ${surname}`,
      email: `${firstName.toLowerCase()}.${surname.toLowerCase()}@example.test`,
      classroomIds: [classroom.id],
    };
  });
});

const artificialIntelligence: CourseModule = {
  id: "artificial-intelligence",
  title: "Artificial Intelligence",
  description: "Explore search, reasoning, and the way intelligent systems make decisions.",
  theme: "green",
};

const machineLearning: CourseModule = {
  id: "machine-learning",
  title: "Machine Learning",
  description: "Train and evaluate models through worked examples and practical labs.",
  theme: "blue",
};

export const courseModules: Record<string, CourseModule[]> = {
  "api-1": [
    artificialIntelligence,
    machineLearning,
    { id: "programming", title: "Programming Foundations", description: "Build programs with control flow, functions, and reusable code.", theme: "purple" },
    { id: "algorithms", title: "Algorithms", description: "Design, compare, and analyze approaches to solving problems.", theme: "amber" },
  ],
  "api-2": [
    machineLearning,
    { id: "data-structures", title: "Data Structures", description: "Work with stacks, queues, trees, and graphs.", theme: "purple" },
  ],
  "gi-1": [
    { id: "web-development", title: "Web Development", description: "Build accessible sites with HTML, CSS, and JavaScript.", theme: "blue" },
    { id: "web-apis", title: "Web APIs", description: "Design HTTP interfaces and connect them to frontend applications.", theme: "green" },
  ],
  "gi-2": [
    { id: "databases", title: "Database Systems", description: "Model relational data and write and optimize SQL queries.", theme: "amber" },
    artificialIntelligence,
  ],
};
