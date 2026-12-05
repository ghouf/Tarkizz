import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, BookOpen, CalendarDays, Layers3, Users } from "lucide-react";
import { Roster } from "@/components/roster";
import { getClassroom, getModules } from "@/lib/data";
import { meetingLabel } from "@/lib/format";
import { modulePath } from "@/lib/lectures";

export const metadata: Metadata = { title: "Class details" };

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = await getClassroom(id);
  if (!result) notFound();
  const { classroom, students } = result;
  const modules = await getModules(id);

  return (
    <>
      <Link href="/" className="back-link"><ArrowLeft size={17} aria-hidden="true" />All classes</Link>
      <div className="page-heading"><div><h1>{classroom.code}</h1><p>{classroom.subject} · {classroom.term}{classroom.status === "archived" && " · Archived"}</p></div></div>
      <p className="class-description">{classroom.description}</p>
      <section className="course-section" aria-labelledby="modules-heading">
        <div className="section-heading">
          <h2 id="modules-heading">Modules</h2>
          <span>{modules.length} {modules.length === 1 ? "module" : "modules"}</span>
        </div>
        {modules.length === 0 ? <div className="empty"><p>No modules have been assigned to this class yet.</p></div> : (
          <div className="class-grid">
            {modules.map((module) => (
              <article className="class-card" key={module.id}>
                <Link href={modulePath(id, module.id)} className="class-link">
                  <div className={`class-cover module-cover ${module.theme}`}>
                    <div className="cover-art" aria-hidden="true"><i /><i /><i /></div>
                    <Layers3 size={21} aria-hidden="true" />
                    <h3>{module.title}</h3>
                    <p>{module.description}</p>
                  </div>
                  <div className="class-info class-bottom">
                    <span>Open module</span>
                    <span className="class-arrow"><ArrowUpRight size={17} aria-hidden="true" /></span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
      <div className="section-heading"><h2>Class overview</h2></div>
      <div className="summary-grid">
        <div className="summary-card"><Users size={21} /><strong>{classroom.studentCount}</strong><span>Enrolled students</span></div>
        <div className="summary-card"><BookOpen size={21} /><strong>{classroom.sessionCount}</strong><span>Completed sessions</span></div>
        <div className="summary-card"><CalendarDays size={21} /><strong>{classroom.meeting ? meetingLabel(classroom.meeting) : "Unscheduled"}</strong><span>{classroom.meeting ? `${classroom.meeting.room} · ${classroom.meeting.timeZone}` : "Recurring class meeting"}</span></div>
      </div>
      <section className="roster-section"><h2>Class roster</h2><Roster students={students} /></section>
    </>
  );
}
