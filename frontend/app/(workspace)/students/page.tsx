import type { Metadata } from "next";
import { Roster } from "@/components/roster";
import { getClassrooms, getStudents } from "@/lib/data";

export const metadata: Metadata = { title: "Students" };

export default async function StudentsPage() {
  const [students, classrooms] = await Promise.all([getStudents(), getClassrooms()]);
  return (
    <>
      <div className="page-heading"><div><h1>Students</h1><p>Browse the rosters for your classes.</p></div></div>
      <Roster students={students} classrooms={classrooms} />
    </>
  );
}
