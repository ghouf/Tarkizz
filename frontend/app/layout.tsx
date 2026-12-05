import "@fontsource-variable/dm-sans";
import "./styles.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { default: "Classes · Tarkizz", template: "%s · Tarkizz" },
  description: "The Tarkizz teaching workspace.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
