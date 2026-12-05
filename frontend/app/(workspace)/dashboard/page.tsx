import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, BookOpen, CalendarDays, Users } from "lucide-react";
import { baseUrl, getClassrooms, getStudents } from "@/lib/data";
import { meetingLabel } from "@/lib/format";
import { DashboardQuizzes } from "@/components/dashboard-quizzes";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [classrooms, students] = await Promise.all([getClassrooms(), getStudents()]);
  const activeClasses = classrooms.filter((classroom) => classroom.status === "active");
  const sessions = classrooms.reduce((total, classroom) => total + classroom.sessionCount, 0);
  const schedule = activeClasses.flatMap((classroom) => classroom.meeting ? [{ ...classroom, meeting: classroom.meeting }] : [])
    .sort((a, b) => a.meeting.weekday - b.meeting.weekday || a.meeting.localTime.localeCompare(b.meeting.localTime));

  return (
    <>
      <div className="page-heading"><div><h1>Dashboard</h1><p>See your teaching activity and weekly schedule.</p></div></div>
      <div className="summary-grid">
        <div className="summary-card"><BookOpen size={21} /><strong>{activeClasses.length}</strong><span>Active classes</span></div>
        <div className="summary-card"><Users size={21} /><strong>{students.length}</strong><span>Students</span></div>
        <div className="summary-card"><CalendarDays size={21} /><strong>{sessions}</strong><span>Completed sessions</span></div>
      </div>
      <section className="schedule">
        <h2>Weekly schedule</h2>
        {schedule.length ? schedule.map(({ id, code, subject, meeting }) => (
          <Link key={id} href={`/classes/${encodeURIComponent(id)}`} className="schedule-row">
            <span><strong>{code}</strong><small>{subject}</small></span>
            <span>{meetingLabel(meeting)} · {meeting.room}</span>
            <ArrowUpRight size={17} aria-hidden="true" />
          </Link>
        )) : <p>No recurring meetings for your active classes.</p>}
      </section>
      {!baseUrl && <DashboardQuizzes />}
    </>
  );
}
