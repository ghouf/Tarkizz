"use client";

import { BookOpen, FileText, Plus, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { loadDemoLectures, saveDemoLecture, type DemoLecture } from "@/lib/demo-lectures";
import { lectureDescriptionLimit, lectureTitleLimit, materialFields, readApiData, validateLecture } from "@/lib/lectures";
import type { Lecture } from "@/lib/types";
import { LectureCard, type StoredLecture } from "./lecture-card";

export function LectureWorkspace({ path, demo, initialLectures }: { path: string; demo: boolean; initialLectures: Lecture[] }) {
  const [lectures, setLectures] = useState<StoredLecture[]>(initialLectures);
  const [loading, setLoading] = useState(demo);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const uploadKey = useRef<string | null>(null);

  useEffect(() => {
    if (!demo) return;
    let current = true;
    loadDemoLectures(path).then(
      (stored) => { if (current) setLectures(stored); },
      () => { if (current) setLoadError("Could not read lectures saved in this browser."); },
    ).finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [demo, path]);

  function resetForm() {
    formRef.current?.reset();
    uploadKey.current = null;
    setError("");
    addButton.current?.focus();
  }

  async function addLecture(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");
    setSaving(true);
    try {
      const values = validateLecture(new FormData(event.currentTarget));
      let lecture: StoredLecture;
      if (demo) {
        const stored: DemoLecture = {
          id: crypto.randomUUID(),
          title: values.title,
          description: values.description,
          createdAt: new Date().toISOString(),
          moduleKey: path,
          qcm: null,
          materials: values.materials.map(({ kind, file }) => ({ kind, filename: file.name, sizeBytes: file.size })),
          files: values.materials,
        };
        try {
          await saveDemoLecture(stored);
        } catch {
          throw new Error("Could not save this lecture in browser storage. Check the available storage and try again.");
        }
        lecture = stored;
      } else {
        uploadKey.current ??= crypto.randomUUID();
        const body = new FormData();
        body.set("title", values.title);
        body.set("description", values.description);
        for (const { kind, file } of values.materials) body.set(kind, file);
        lecture = await readApiData<Lecture>(await fetch(`/api${path}/lectures`, {
          method: "POST",
          headers: { "X-Tarkizz-Request": "workspace", "Idempotency-Key": uploadKey.current },
          body,
        }));
      }
      setLectures((current) => [lecture, ...current.filter((entry) => entry.id !== lecture.id)]);
      setNotice(`Added “${lecture.title}”.`);
      dialog.current?.close();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not add the lecture. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="lectures-heading">
      <div className="section-heading lecture-heading">
        <div><h2 id="lectures-heading">Lectures</h2><p>{demo ? "Demo lectures and files are saved in this browser." : `${lectures.length} ${lectures.length === 1 ? "lecture" : "lectures"}`}</p></div>
        <button ref={addButton} type="button" className="button icon-button" onClick={() => dialog.current?.showModal()} disabled={loading}>
          <Plus size={17} aria-hidden="true" />New lecture
        </button>
      </div>
      <p className="sr-only" role="status">{notice}</p>
      {loadError && <p className="course-message error-message" role="alert">{loadError}</p>}
      {loading ? <p role="status" className="course-message">Loading lectures…</p> : lectures.length === 0 ? (
        <div className="empty lecture-empty"><BookOpen size={27} aria-hidden="true" /><h3>No lectures yet</h3><p>Add a lecture to start organizing materials for this module.</p></div>
      ) : (
        <div className="lecture-list">
          {lectures.map((lecture) => <LectureCard key={lecture.id} lecture={lecture} path={path} demo={demo} />)}
        </div>
      )}
      <dialog ref={dialog} className="lecture-dialog" aria-labelledby="new-lecture-heading"
        onClose={resetForm} onCancel={(event) => { if (saving) event.preventDefault(); }}>
        <div className="dialog-heading">
          <div><h2 id="new-lecture-heading">New lecture</h2><p>Add a title and at least one file.</p></div>
          <button type="button" className="quiet-icon" aria-label="Close" disabled={saving} onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <form ref={formRef} className="lecture-form" onSubmit={addLecture} onChange={() => { uploadKey.current = null; }}>
          <fieldset className="lecture-form-fields" disabled={saving}>
            <legend className="sr-only">Lecture details</legend>
            <label>Lecture title<input name="title" required maxLength={lectureTitleLimit} placeholder="e.g. Introduction to supervised learning" autoFocus /></label>
            <label>Description <span>(optional)</span><textarea name="description" rows={3} maxLength={lectureDescriptionLimit} placeholder="Summarize what this lecture covers" /></label>
            <fieldset>
              <legend>Lecture files</legend>
              <p className="file-hint">Up to 20 MiB per file and 50 MiB in total.</p>
              <div className="file-grid">
                {materialFields.map(({ kind, label, extensions }) => (
                  <label className="file-field" key={kind}>
                    <span><FileText size={16} aria-hidden="true" />{label}</span>
                    <small>{extensions.map((extension) => extension.slice(1).toUpperCase()).join(" / ")}</small>
                    <input type="file" name={kind} accept={extensions.join(",")} />
                  </label>
                ))}
              </div>
            </fieldset>
          </fieldset>
          {error && <p className="course-message error-message" role="alert">{error}</p>}
          <div className="dialog-actions">
            <button type="button" className="secondary-button" disabled={saving} onClick={() => dialog.current?.close()}>Cancel</button>
            <button type="submit" className="button" disabled={saving}>{saving ? "Adding…" : "Add lecture"}</button>
          </div>
        </form>
      </dialog>
    </section>
  );
}
