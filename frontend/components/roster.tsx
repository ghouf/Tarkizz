"use client";

import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { Classroom, Student } from "@/lib/types";

export function Roster({ students, classrooms }: { students: Student[]; classrooms?: Classroom[] }) {
  const [query, setQuery] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const term = query.trim().toLowerCase();
  const codes = new Map(classrooms?.map(({ id, code }) => [id, code]));
  const filtered = students.filter((student) =>
    (!classroomId || student.classroomIds.includes(classroomId)) &&
    `${student.name} ${student.email} ${student.id}`.toLowerCase().includes(term),
  ).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <div className="list-toolbar">
        <p className="result-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? "student" : "students"}</p>
        <div className="filters">
          <label className="search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Search students" placeholder="Search students…" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          {classrooms && <label className="select"><select aria-label="Filter students by class" value={classroomId} onChange={(event) => setClassroomId(event.target.value)}><option value="">All classes</option>{classrooms.map((entry) => <option key={entry.id} value={entry.id}>{entry.code}</option>)}</select><ChevronDown size={15} aria-hidden="true" /></label>}
        </div>
      </div>
      {filtered.length ? (
        <div className="table-wrap">
          <table>
            <caption className="sr-only">Student roster</caption>
            <thead><tr><th scope="col">Name</th><th scope="col">Student ID</th><th scope="col">Email</th>{classrooms && <th scope="col">Classes</th>}</tr></thead>
            <tbody>{filtered.map((student) => (
              <tr key={student.id}><th scope="row">{student.name}</th><td>{student.id}</td><td>{student.email}</td>{classrooms && <td>{student.classroomIds.map((id) => codes.get(id) ?? id).join(", ") || "—"}</td>}</tr>
            ))}</tbody>
          </table>
        </div>
      ) : <div className="empty"><h2>No students found</h2><p>{students.length ? "Try a different search or class." : "Enrolled students will appear here."}</p></div>}
    </>
  );
}
