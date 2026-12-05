"use client";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <section className="empty">
      <h1>Couldn’t load this page</h1>
      <p>Check your connection and try again.</p>
      <button className="button" onClick={reset}>Try again</button>
    </section>
  );
}
