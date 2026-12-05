"use client";

import { BookOpen, ChevronDown, GraduationCap, LayoutGrid, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Teacher } from "@/lib/types";

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutGrid },
  { label: "Students", href: "/students", icon: Users },
  { label: "Classes", href: "/", icon: BookOpen },
];

export function Shell({ teacher, children }: { teacher: Teacher; children: ReactNode }) {
  const pathname = usePathname();
  const active = pathname.startsWith("/classes/") ? "/" : pathname;
  const initials = teacher.name.split(/\s+/).slice(0, 2).map((name) => name[0]).join("");

  return (
    <div className="workspace">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-icon"><GraduationCap size={23} strokeWidth={1.8} /></span>
          Tarkizz<span className="brand-dot">.</span>
        </Link>
        <nav aria-label="Main navigation">
          {navigation.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className="nav-link" aria-current={href === active ? (pathname === href ? "page" : "location") : undefined}>
              <Icon size={18} strokeWidth={1.75} /><span>{label}</span>
            </Link>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="institution-icon"><GraduationCap size={17} /></span>
          <span><strong>{teacher.institution}</strong><small>Teaching workspace</small></span>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <button className="account-button" popoverTarget="teacher-account" aria-label={`Open account for ${teacher.name}`}>
            <span className="avatar">{initials}</span>
            <span className="account-name">{teacher.name}</span>
            <ChevronDown size={15} strokeWidth={1.75} />
          </button>
          <div id="teacher-account" className="account-panel" popover="auto">
            <strong>{teacher.name}</strong>
            <span>{teacher.email}</span>
            <span>Teacher · {teacher.institution}</span>
          </div>
        </header>
        <main id="main-content" className="content">{children}</main>
      </div>
    </div>
  );
}
