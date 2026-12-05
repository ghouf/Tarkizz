import Link from "next/link";

export default function ModuleNotFound() {
  return (
    <section className="empty">
      <h1>Module not found</h1>
      <p>This module may have moved or been removed.</p>
      <Link href="/" className="button">Back to classes</Link>
    </section>
  );
}
