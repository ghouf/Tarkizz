import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LectureWorkspace } from "@/components/lecture-workspace";
import { baseUrl, getClassroom, getModule } from "@/lib/data";
import { modulePath } from "@/lib/lectures";

export const metadata: Metadata = { title: "Module lectures" };

export default async function ModulePage({ params }: { params: Promise<{ id: string; moduleId: string }> }) {
  const { id, moduleId } = await params;
  const [classDetail, detail] = await Promise.all([getClassroom(id), getModule(id, moduleId)]);
  if (!classDetail || !detail) notFound();
  const { module, lectures } = detail;
  const path = modulePath(id, moduleId);

  return (
    <>
      <Link href={`/classes/${encodeURIComponent(id)}`} className="back-link">
        <ArrowLeft size={17} aria-hidden="true" />{classDetail.classroom.code} modules
      </Link>
      <div className="page-heading"><div><h1>{module.title}</h1><p>{module.description}</p></div></div>
      <LectureWorkspace key={path} path={path} demo={!baseUrl} initialLectures={lectures} />
    </>
  );
}
