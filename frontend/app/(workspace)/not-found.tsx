import Link from "next/link";

export default function NotFound() {
  return <section className="empty"><h1>Class not found</h1><p>The class may have moved or been removed.</p><Link href="/" className="button">Back to classes</Link></section>;
}
