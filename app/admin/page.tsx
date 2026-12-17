import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Pencil,
  Plus,
} from "lucide-react";
import { ActivityEditor } from "../../components/activity-editor";
import { Brand } from "../../components/site-chrome";
import { SignOutButton } from "../../components/sign-out-button";
import { loadAdminActivities } from "../../lib/activities";
import { formatDate } from "../../lib/model";
import { signOut } from "../actions";

export const metadata: Metadata = {
  title: "Dashboard admin",
  robots: { index: false, follow: false },
};

export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; status?: string }>;
}) {
  const [query, { activities, displayName: accountName, failed }] = await Promise.all([
    searchParams,
    loadAdminActivities(),
  ]);

  const selected = activities.find((entry) => entry.id === query.edit);

  const published = activities.filter(
    (entry) => entry.is_published && !entry.deletion_pending,
  ).length;

  const drafts = activities.filter(
    (entry) => !entry.is_published && !entry.deletion_pending,
  ).length;

  const pending = activities.length - published - drafts;

  const displayName =
    typeof accountName === "string" && accountName.trim()
      ? accountName.trim()
      : "Admin Jurnal";

  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join("")
    .toLocaleUpperCase("id-ID");

  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const summary = [
    { label: "Total aktivitas", value: activities.length },
    { label: "Tayang", value: published },
    { label: "Draf", value: drafts },
    ...(pending > 0 ? [{ label: "Hapus tertunda", value: pending }] : []),
  ];

  return (
    <div className="dashboard">
      <header className="header shell admin-header dashboard-header">
        <Brand />

        <nav aria-label="Navigasi admin">
          <Link className="dashboard-control" href="/">
            Lihat situs <ArrowUpRight size={16} aria-hidden="true" />
          </Link>

          <div className="dashboard-account">
            <span className="dashboard-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="dashboard-name">{displayName}</span>

            <form action={signOut}>
              <SignOutButton />
            </form>
          </div>
        </nav>
      </header>

      <main className="shell admin-main">
        <section className="dashboard-hero" aria-labelledby="dashboard-title">
          <div className="dashboard-intro">
            <div>
              <h1 id="dashboard-title">Kelola aktivitas</h1>
              <p>Catat kegiatan, tambahkan foto, dan pilih apa yang tampil di jurnal.</p>
            </div>

            {!failed && (
              <Link href="/admin#editor" className="primary-button dashboard-add">
                <Plus size={19} aria-hidden="true" />
                Tambah aktivitas
              </Link>
            )}
          </div>

          {!failed && (
            <dl className="dashboard-stats">
              {summary.map(({ label, value }) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>

        {query.status === "terhapus" && (
          <p className="notice success" role="status">
            Aktivitas berhasil dihapus.
          </p>
        )}

        {failed ? (
          <p className="notice error" role="alert">
            Daftar aktivitas gagal dimuat. Muat ulang halaman untuk mencoba lagi.
          </p>
        ) : (
          <div className="admin-grid dashboard-grid">
            <aside
              className="admin-list dashboard-panel"
              aria-labelledby="activity-list-title"
            >
              <div className="dashboard-panel-title">
                <span className="dashboard-panel-icon">
                  <BookOpen size={19} aria-hidden="true" />
                </span>
                <h2 id="activity-list-title">Daftar aktivitas</h2>
              </div>

              {activities.length === 0 ? (
                <p className="dashboard-empty">
                  Aktivitas yang kamu simpan akan muncul di sini.
                </p>
              ) : (
                <ul className="dashboard-list">
                  {activities.map((entry) => {
                    const status = entry.deletion_pending
                      ? "pending"
                      : entry.is_published ? "published" : "draft";

                    return (
                      <li key={entry.id}>
                        <Link
                          className="dashboard-row"
                          href={`/admin?edit=${entry.id}#editor`}
                          aria-current={selected?.id === entry.id ? "page" : undefined}
                        >
                          <div className="dashboard-entry">
                            <strong>{entry.title}</strong>

                            <span className="dashboard-date">
                              <CalendarDays size={14} aria-hidden="true" />
                              <time dateTime={entry.activity_date}>
                                {formatDate(entry.activity_date)}
                              </time>
                            </span>

                            <span className="dashboard-status" data-status={status}>
                              {status === "pending"
                                ? "Hapus tertunda"
                                : status === "published" ? "Tayang" : "Draf"}
                            </span>
                          </div>

                          <span className="dashboard-row-icon">
                            <Pencil size={15} aria-hidden="true" />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </aside>

            <section
              id="editor"
              className="admin-editor dashboard-panel"
              aria-labelledby="activity-editor-title"
            >
              <div className="dashboard-panel-title">
                <span className="dashboard-panel-icon">
                  <Pencil size={18} aria-hidden="true" />
                </span>

                <h2 id="activity-editor-title">
                  {selected?.deletion_pending
                    ? "Lanjutkan penghapusan"
                    : selected ? "Edit aktivitas" : "Aktivitas baru"}
                </h2>
              </div>

              <ActivityEditor
                key={selected?.id ?? "new"}
                activity={selected}
                today={today}
                justCreated={!!selected && query.status === "tersimpan"}
              />
            </section>
          </div>
        )}
      </main>
    </div>
  );
}