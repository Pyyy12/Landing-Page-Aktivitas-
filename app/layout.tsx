import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/manrope";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/newsreader/wght-italic.css";
import { PageMotion } from "../components/page-motion";
import { SiteIntro } from "../components/site-intro";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Jurnal Aktivitas — Zulfan Lutfiansyah",
    template: "%s · Jurnal Aktivitas",
  },
  description:
    "Dokumentasi aktivitas, pengalaman, dan catatan kerja Zulfan Lutfiansyah.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>
        <SiteIntro />
        <PageMotion>{children}</PageMotion>
      </body>
    </html>
  );
}