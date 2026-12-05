import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, CalendarDays, Users } from "lucide-react";
import { Roster } from "@/components/roster";
import { getClassroom } from "@/lib/data";
import { meetingLabel } from "@/lib/format";

export const metadata: Metadata = { title: "Class details" };

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getClassroom(id);
  if (!result) notFound();
  const { classroom, students } = result;

  return (
    <>
      <Link href="/" className="back-link"><ArrowLeft size={17} aria-hidden="true" />All classes</Link>
      <div className="page-heading"><div><h1>{classroom.code}</h1><p>{classroom.subject} · {classroom.term}{classroom.status === "archived" && " · Archived"}</p></div></div>
      <p className="class-description">{classroom.description}</p>
      <div className="summary-grid">
        <div className="summary-card"><Users size={21} /><strong>{classroom.studentCount}</strong><span>Enrolled students</span></div>
        <div className="summary-card"><BookOpen size={21} /><strong>{classroom.sessionCount}</strong><span>Completed sessions</span></div>
        <div className="summary-card"><CalendarDays size={21} /><strong>{classroom.meeting ? meetingLabel(classroom.meeting) : "Unscheduled"}</strong><span>{classroom.meeting ? `${classroom.meeting.room} · ${classroom.meeting.timeZone}` : "Recurring class meeting"}</span></div>
      </div>
      <section className="roster-section"><h2>Class roster</h2><Roster students={students} /></section>
    </>
  );
}
