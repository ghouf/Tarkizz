"use client";

import { useState } from "react";
import { ArrowUpRight, BookOpen, CalendarDays, ChevronDown, Search, Users } from "lucide-react";
import Link from "next/link";
import { meetingLabel } from "@/lib/format";
import type { Classroom } from "@/lib/types";

export function ClassCard({ classroom }: { classroom: Classroom }) {
  const { id, code, subject, studentCount, sessionCount, meeting, status, theme } = classroom;
  return (
    <article className="class-card">
      <Link href={`/classes/${encodeURIComponent(id)}`} className="class-link" aria-label={`Open ${code}: ${subject}`}>
        <div className={`class-cover ${theme}`}>
          <div className="cover-art" aria-hidden="true"><i /><i /><i /></div>
          <span className="class-status"><span />{status === "active" ? "Active" : "Archived"}</span>
          <h2>{code}</h2>
          <p>{subject}</p>
        </div>
        <div className="class-info">
          <div className="class-metrics">
            <span><Users size={16} aria-hidden="true" />{studentCount} {studentCount === 1 ? "student" : "students"}</span>
            <span><BookOpen size={16} aria-hidden="true" />{sessionCount} {sessionCount === 1 ? "session" : "sessions"}</span>
          </div>
          <div className="class-bottom">
            <span><CalendarDays size={16} aria-hidden="true" />{meeting ? `${meetingLabel(meeting)} · ${meeting.room}` : "No recurring meeting"}</span>
            <span className="class-arrow"><ArrowUpRight size={17} aria-hidden="true" /></span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export function Classes({ classrooms }: { classrooms: Classroom[] }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const term = classrooms[0]?.term;
  const sharedTerm = term && classrooms.every((classroom) => classroom.term === term) ? term : null;
  const filtered = classrooms.filter((classroom) =>
    (status === "all" || classroom.status === status) &&
    `${classroom.code} ${classroom.subject}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <>
      <div className="page-heading">
        <div><h1>My classes</h1><p>View your classes, schedules, and student rosters.</p></div>
        {sharedTerm && <span className="term"><CalendarDays size={16} aria-hidden="true" />{sharedTerm}</span>}
      </div>
      <div className="list-toolbar">
        <p className="result-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? "class" : "classes"}</p>
        <div className="filters">
          <label className="search"><Search size={17} aria-hidden="true" /><input type="search" aria-label="Search classes" placeholder="Search classes…" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
          <label className="select"><select aria-label="Class status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All classes</option><option value="active">Active</option><option value="archived">Archived</option></select><ChevronDown size={15} aria-hidden="true" /></label>
        </div>
      </div>
      {filtered.length ? <div className="class-grid">{filtered.map((classroom) => <ClassCard key={classroom.id} classroom={classroom} />)}</div> :
        <div className="empty"><BookOpen size={25} /><h2>No classes found</h2><p>{classrooms.length ? "Try a different search or status." : "Classes will appear here when they are available."}</p></div>}
    </>
  );
}
