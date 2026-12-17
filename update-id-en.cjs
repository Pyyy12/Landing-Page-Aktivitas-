const fs = require("node:fs");

const pending = new Map();

function read(path) {
  if (!pending.has(path)) {
    pending.set(path, fs.readFileSync(path, "utf8").replace(/\r\n/g, "\n"));
  }
  return pending.get(path);
}

function add(path, content) {
  pending.set(path, content.trimStart());
}

function edit(path, pattern, replacement) {
  const source = read(path);
  const found = pattern instanceof RegExp
    ? pattern.test(source)
    : source.includes(pattern);

  if (!found) {
    throw new Error(`Potongan kode tidak ditemukan di ${path}. Belum ada file yang diubah.`);
  }

  pending.set(path, source.replace(pattern, () => replacement));
}

function importAfter(path, imports) {
  const source = read(path);
  const last = [...source.matchAll(/^import .+;$/gm)].at(-1);

  if (!last) throw new Error(`Bagian import tidak ditemukan di ${path}.`);

  const end = last.index + last[0].length;
  pending.set(path, source.slice(0, end) + "\n" + imports + source.slice(end));
}

function translateText(path, id, en) {
  const pattern = id
    .split(/\s+/)
    .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
    .join("\\s+");

  edit(
    path,
    new RegExp(">\\s*" + pattern + "(?=\\s*<)"),
    `>{tr(language, ${JSON.stringify(id)}, ${JSON.stringify(en)})}`
  );
}

function translateLabel(path, id, en) {
  edit(path, `aria-label="${id}"`, `aria-label={tr(language, "${id}", "${en}")}`);
}

function localizeChrome(path) {
  edit(path, "<Header />", "<Header language={language} />");
  edit(path, "<Footer />", "<Footer language={language} />");
}

add("lib/language.ts", `
import type { Activity } from "./model";

export type Language = "id" | "en";

export function tr(language: Language, id: string, en: string) {
  return language === "en" ? en : id;
}

const englishCategories: Record<Activity["category"], string> = {
  Pekerjaan: "Work",
  Belajar: "Learning",
  Komunitas: "Community",
  Pribadi: "Personal",
};

export function categoryLabel(category: Activity["category"], language: Language) {
  return tr(language, category, englishCategories[category]);
}

export function localizedDate(date: string, language: Language) {
  return new Intl.DateTimeFormat(language === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}
`);

add("app/language-actions.ts", `
"use server";

import { cookies } from "next/headers";
import type { Language } from "../lib/language";

export async function getLanguage(): Promise<Language> {
  return (await cookies()).get("journal_language")?.value === "en" ? "en" : "id";
}

export async function setLanguage(form: FormData) {
  const language = form.get("language");

  if (language !== "id" && language !== "en") return;

  (await cookies()).set("journal_language", language, {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
  });
}
`);

add("lib/sample-en.ts", `
import type { Activity } from "./model";

const entries: Record<string, { title: string; description: string }> = {
  "diskusi-tim": {
    title: "Reviewing progress with the team",
    description: \`We reviewed our internal application by walking through the request list together. Some status names were too similar, and it took several steps to find when a request had last been updated.

We agreed to clarify the status names and place the update time next to each one. After the meeting, I prepared sample requests for the next round of testing.\`,
  },
  lokakarya: {
    title: "Building a prototype together",
    description: \`At a web development workshop, we built a small prototype and asked other participants to try it. Watching someone else use the form helped me spot validation messages that were too far from the relevant fields.

I moved those messages next to the fields and rewrote them to explain what to fix. The review made the form easier to follow.\`,
  },
  kolaborasi: {
    title: "Student association planning meeting",
    description: \`Our student association met to plan an upcoming event. Each division shared what it had completed and what it needed from the other teams.

We agreed to confirm the venue, open registration, and prepare the announcement. I helped write up the decisions, including who was responsible for each task and when it was due.\`,
  },
  "ruang-kerja": {
    title: "Preparing an internal app for the team",
    description: \`I started by observing how the team tracked requests across several spreadsheets. The first design brought each request's current status, owner, and most recent update into one view.

Two colleagues tried the workflow with sample data. They found the request history but hesitated when changing a status, so I clarified the button label and placed the history next to the status.

I then wrote a short guide covering the most common tasks and shared the trial version with the team. Their feedback helped decide what to fix before a wider rollout.\`,
  },
};

export function englishDemo(activity: Activity): Activity {
  const copy = entries[activity.id];
  if (!copy) return activity;

  return {
    ...activity,
    ...copy,
    photos: activity.photos.map((photo) => ({
      ...photo,
      caption: photo.caption === activity.title ? copy.title : photo.caption,
    })),
  };
}
`);

add("components/site-chrome.tsx", `
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { setLanguage } from "../app/language-actions";
import { tr, type Language } from "../lib/language";

export function Brand({ language = "id" }: { language?: Language }) {
  return (
    <Link href="/" className="brand" aria-label={tr(language, "Jurnal Aktivitas, beranda", "Activity Journal, home")}>
      <span className="brand-mark" aria-hidden="true">Z</span>
      <span>{tr(language, "Jurnal Aktivitas", "Activity Journal")}</span>
    </Link>
  );
}

export function Header({ language = "id" }: { language?: Language }) {
  return (
    <header className="header shell public-header">
      <Brand language={language} />

      <div className="public-nav">
        <nav aria-label={tr(language, "Navigasi utama", "Main navigation")}>
          <Link href="/#aktivitas">{tr(language, "Aktivitas", "Activities")}</Link>
          <Link href="/#tentang">{tr(language, "Tentang saya", "About me")}</Link>
        </nav>

        <form action={setLanguage} className="language-switch" role="group" aria-label={tr(language, "Bahasa", "Language")}>
          <button type="submit" name="language" value="id" lang="id" aria-label="Bahasa Indonesia" aria-pressed={language === "id"}>ID</button>
          <button type="submit" name="language" value="en" lang="en" aria-label="English" aria-pressed={language === "en"}>EN</button>
        </form>
      </div>
    </header>
  );
}

export function Footer({ language = "id" }: { language?: Language }) {
  return (
    <footer className="footer shell">
      <span>© {new Intl.DateTimeFormat("id-ID", { year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date())} Zulfan Lutfiansyah</span>
      <a href="https://zulfanlutfi.cv/" target="_blank" rel="noreferrer">
        {tr(language, "Portofolio", "Portfolio")} <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    </footer>
  );
}
`);

add("app/template.tsx", `
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="route-enter">{children}</div>;
}
`);

add("app/not-found.tsx", `
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Header, Footer } from "../components/site-chrome";
import { getLanguage } from "./language-actions";
import { tr } from "../lib/language";

export default async function NotFound() {
  const language = await getLanguage();

  return (
    <>
      <Header language={language} />
      <main className="shell detail">
        <h1>{tr(language, "Halaman tidak ditemukan", "Page not found")}</h1>
        <Link className="back-link" href="/">
          <ArrowLeft size={17} aria-hidden="true" />
          {tr(language, "Kembali ke beranda", "Back to home")}
        </Link>
      </main>
      <Footer language={language} />
    </>
  );
}
`);

const layout = "app/layout.tsx";
importAfter(layout, `import { getLanguage } from "./language-actions";
import { tr } from "../lib/language";`);

edit(layout, /export const metadata: Metadata = \{[\s\S]*?\n\};/, `export async function generateMetadata(): Promise<Metadata> {
  const language = await getLanguage();
  const title = tr(language, "Jurnal Aktivitas", "Activity Journal");

  return {
    title: { default: \`\${title} — Zulfan Lutfiansyah\`, template: \`%s · \${title}\` },
    description: tr(language, "Catatan kerja dan galeri kegiatan Zulfan Lutfiansyah.", "Work notes and activity photos by Zulfan Lutfiansyah."),
  };
}`);

edit(layout, "export default function RootLayout", "export default async function RootLayout");
edit(layout, '<html lang="id"', '<html lang={await getLanguage()}');

const home = "app/page.tsx";
edit(home, 'import { formatDate, photoUrl } from "../lib/model";', 'import { photoUrl } from "../lib/model";');
importAfter(home, `import { categoryLabel, localizedDate, tr } from "../lib/language";
import { englishDemo } from "../lib/sample-en";
import { getLanguage } from "./language-actions";`);

edit(home, "const { activities, demo, failed } = await loadPublicActivities();", `const [language, result] = await Promise.all([
    getLanguage(),
    loadPublicActivities(),
  ]);
  const { demo, failed } = result;
  const activities = demo && language === "en"
    ? result.activities.map(englishDemo)
    : result.activities;`);

localizeChrome(home);
edit(home, /Catatan kerja(?=\s*<br)/, '{tr(language, "Catatan kerja", "Work notes")}');
edit(home, "&amp; keseharian.", '{tr(language, "& keseharian.", "& everyday life.")}');
edit(home, /Saya mencatat keseharian sebagai full-stack developer,[\s\S]*?(?=\s*<\/p>)/,
  '{tr(language, "Saya mencatat keseharian sebagai full-stack developer, mulai dari diskusi tim dan pengerjaan aplikasi internal hingga hal baru yang saya pelajari.", "I write about my day-to-day work as a full-stack developer, from team discussions and internal applications to what I learn along the way.")}');
edit(home, "Jelajahi aktivitas", '{tr(language, "Jelajahi aktivitas", "Explore activities")}');
edit(home, /demo\s*\?\s*"Contoh aktivitas"\s*:\s*featured\.category/,
  'demo ? tr(language, "Contoh aktivitas", "Sample activity") : categoryLabel(featured.category, language)');
edit(home, "formatDate(featured.activity_date)", "localizedDate(featured.activity_date, language)");
edit(home, "<PhotoRecap photos={recapPhotos} />", "<PhotoRecap photos={recapPhotos} language={language} />");
edit(home, "<ActivityGrid activities={activities} demo={demo} />", "<ActivityGrid activities={activities} demo={demo} language={language} />");
translateText(home, "Arsip aktivitas", "Activity archive");
translateText(home, "Tentang saya", "About me");
translateText(home, "Aktivitas sedang tidak dapat dimuat. Coba muat ulang halaman.", "Activities are unavailable. Try refreshing the page.");
edit(home, /Foto dan catatan dari kegiatan kerja,[\s\S]*?(?=\s*<\/p>)/,
  '{tr(language, "Foto dan catatan dari kegiatan kerja, sesi belajar, serta kegiatan komunitas dan himpunan.", "Photos and notes from work, learning sessions, and community activities.")}');
edit(home, /Saya bekerja sebagai full-stack developer di PT[\s\S]*?(?=\s*<\/p>)/,
  '{tr(language, "Saya bekerja sebagai full-stack developer di PT Gemala Kempa Daya. Saya mengembangkan aplikasi internal dengan Laravel dan Python serta bekerja dengan PostgreSQL dan Oracle.", "I am a full-stack developer at PT Gemala Kempa Daya. I build internal applications with Laravel and Python and work with PostgreSQL and Oracle.")}');
edit(home, /Lihat portofolio(?: saya)?(?=\s*<ArrowUpRight)/,
  '{tr(language, "Lihat portofolio saya", "View my portfolio")}');

const grid = "components/activity-grid.tsx";
importAfter(grid, 'import { categoryLabel, localizedDate, tr, type Language } from "../lib/language";');
edit(grid, "import { categories, formatDate, photoUrl, type Activity }", "import { categories, photoUrl, type Activity }");
edit(grid, /export function ActivityGrid\([\s\S]*?\) \{/,
  'export function ActivityGrid({ activities, demo, language = "id" }: { activities: Activity[]; demo: boolean; language?: Language }) {');
edit(grid, />\s*\{tag\}\s*<\/button>/,
  '>{tag === "Semua" ? tr(language, "Semua", "All") : categoryLabel(tag as Activity["category"], language)}</button>');
translateLabel(grid, "Filter aktivitas", "Filter activities");
translateText(grid, "Belum ada aktivitas yang dipublikasikan.", "No activities have been published yet.");
edit(grid, "{visible.length} aktivitas",
  '{visible.length} {tr(language, "aktivitas", visible.length === 1 ? "activity" : "activities")}');
edit(grid, '<div className="activity-grid">', '<div key={category} className="activity-grid filter-enter">');
edit(grid, "<span>{entry.category}</span>", "<span>{categoryLabel(entry.category, language)}</span>");
edit(grid, "formatDate(entry.activity_date)", "localizedDate(entry.activity_date, language)");
translateText(grid, "Foto dan catatan di atas adalah contoh untuk pratinjau.", "These photographs and notes are for demonstration.");
edit(grid, '`Foto ${entry.title}`', '`${tr(language, "Foto", "Photos")}: ${entry.title}`');
edit(grid, '`Foto ${index + 2}`', '`${tr(language, "Foto", "Photo")} ${index + 2}`');

const recap = "components/photo-recap.tsx";
importAfter(recap, 'import { tr, type Language } from "../lib/language";');
edit(recap, "({ photos }: { photos: RecapPhoto[] })",
  '({ photos, language = "id" }: { photos: RecapPhoto[]; language?: Language })');
translateText(recap, "Rekap foto", "Photo highlights");
translateText(recap, "Pilih foto untuk melihatnya lebih dekat.", "Select a photo for a closer look.");
edit(recap, "Buka galeri", '{tr(language, "Buka galeri", "Open gallery")}');
edit(recap, 'zoomed ? "Kembalikan ukuran foto" : "Zoom foto"',
  'zoomed ? tr(language, "Kembalikan ukuran foto", "Reset zoom") : tr(language, "Zoom foto", "Zoom in")');
translateLabel(recap, "Tutup foto", "Close photo");
translateLabel(recap, "Tampilan foto", "Photo viewer");
translateLabel(recap, "Foto sebelumnya", "Previous photo");
translateLabel(recap, "Foto berikutnya", "Next photo");

const detail = "app/aktivitas/[id]/page.tsx";
edit(detail, 'import { formatDate, photoUrl } from "../../../lib/model";', 'import { photoUrl } from "../../../lib/model";');
importAfter(detail, `import { categoryLabel, localizedDate, tr } from "../../../lib/language";
import { englishDemo } from "../../../lib/sample-en";
import { getLanguage } from "../../language-actions";`);

edit(detail, /const \{ activities, demo, failed \} = await loadPublicActivities\(id\);\s*const activity = activities\[0\];/,
  `const [language, result] = await Promise.all([
    getLanguage(),
    loadPublicActivities(id),
  ]);
  const { activities, demo, failed } = result;
  const original = activities[0];
  const activity = original && demo && language === "en" ? englishDemo(original) : original;
  const fullPhotoLabel = tr(language, "Lihat foto penuh", "View full photo");`);

localizeChrome(detail);
edit(detail, "Kembali ke arsip", '{tr(language, "Kembali ke arsip", "Back to archive")}');
edit(detail, /Lihat foto penuh(?=\s*<ArrowUpRight)/, "{fullPhotoLabel}");
edit(detail, '`Lihat foto penuh: ${photo.caption || `foto ${index + 2}`}`', '`${fullPhotoLabel}: ${photo.caption || index + 2}`');
edit(detail, '`Foto ${index + 2} — ${activity.title}`', '`${tr(language, "Foto", "Photo")} ${index + 2} — ${activity.title}`');
edit(detail, "{activity.category}", "{categoryLabel(activity.category, language)}");
edit(detail, "formatDate(activity.activity_date)", "localizedDate(activity.activity_date, language)");
edit(detail, "{activity.photos.length} foto",
  '{activity.photos.length} {tr(language, "foto", activity.photos.length === 1 ? "photo" : "photos")}');

for (const [id, en] of [
  ["Informasi kegiatan", "Activity details"],
  ["Kategori", "Category"],
  ["Tanggal", "Date"],
  ["Dokumentasi", "Photos"],
  ["Catatan kegiatan", "Activity notes"],
  ["Foto lainnya", "More photos"],
  ["Foto dan catatan contoh untuk pratinjau.", "Sample photos and notes for demonstration."],
  ["Aktivitas sedang tidak dapat dimuat. Coba muat ulang halaman.", "This activity is unavailable. Try refreshing the page."],
]) {
  translateText(detail, id, en);
}

const css = "app/globals.css";
pending.set(css, read(css) + `

.public-nav, .language-switch {
  display: flex;
  align-items: center;
}

.public-nav { gap: 18px; }

.language-switch {
  gap: 3px;
  padding: 3px;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--white);
}

.language-switch button {
  min-width: 34px;
  min-height: 32px;
  padding: 4px 8px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  font-size: .77rem;
  font-weight: 750;
}

.language-switch button[aria-pressed="true"] {
  background: var(--accent-dark);
  color: var(--white);
}

.route-enter,
.filter-enter {
  animation: content-enter 260ms ease-out both;
}

.filter-enter { animation-duration: 220ms; }
.recap-dialog[open] { animation: content-enter 200ms ease-out both; }

@keyframes content-enter {
  from { opacity: .35; translate: 0 7px; }
  to { opacity: 1; translate: 0; }
}

button, a[href] {
  transition: scale 150ms ease, color 160ms ease, background-color 160ms ease,
    border-color 160ms ease, box-shadow 160ms ease;
}

button:active:not(:disabled),
a[href]:active:not(.card-link, .hero-link) {
  scale: .97;
}

:is(.card-link, .hero-link):active {
  scale: .992;
}

@media (max-width: 600px) {
  .public-header { flex-wrap: wrap; padding-block: 12px; }
  .public-nav { flex: 1 1 100%; justify-content: space-between; gap: 8px; }
}

@media (prefers-reduced-motion: reduce) {
  .route-enter, .filter-enter, .recap-dialog[open] { animation: none; }
  button:active:not(:disabled), a[href]:active { scale: 1; }
}
`);

for (const [path, content] of pending) {
  fs.writeFileSync(path, content, "utf8");
}

console.log("Pilihan ID/EN dan animasi sudah dipasang.");