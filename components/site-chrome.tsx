import { ArrowUpRight, BookOpen, House, Images, UserRound } from "lucide-react";
import { setLanguage } from "../app/language-actions";
import { tr, type Language } from "../lib/language";
import { MotionLink } from "./page-motion";
import styles from "./site-chrome.module.css";

type ChromeProps = {
  language?: Language;
};

export function Brand({ language = "id" }: ChromeProps) {
  return (
    <MotionLink
      href="/"
      className="brand"
      aria-label={tr(
        language,
        "Jurnal Aktivitas, beranda",
        "Activity Journal, home",
      )}
    >
      <span className="brand-mark" aria-hidden="true">
        Z
      </span>
      <span>{tr(language, "Jurnal Aktivitas", "Activity Journal")}</span>
    </MotionLink>
  );
}

export function Header({ language = "id" }: ChromeProps) {
  return (
    <header className={`shell ${styles.header}`}>
      <Brand language={language} />

      <nav
        className={styles.nav}
        aria-label={tr(language, "Navigasi utama", "Main navigation")}
      >
        <MotionLink href="/">
          <House aria-hidden="true" />
          {tr(language, "Beranda", "Home")}
        </MotionLink>

        <MotionLink href="/#aktivitas">
          <BookOpen aria-hidden="true" />
          {tr(language, "Aktivitas", "Activities")}
        </MotionLink>

        <MotionLink href="/#galeri">
          <Images aria-hidden="true" />
          {tr(language, "Galeri", "Gallery")}
        </MotionLink>

        <MotionLink href="/#tentang">
          <UserRound aria-hidden="true" />
          {tr(language, "Tentang", "About")}
        </MotionLink>
      </nav>

      <form
        action={setLanguage}
        className={styles.switcher}
        role="group"
        aria-label={tr(language, "Bahasa", "Language")}
      >
        <button
          type="submit"
          name="language"
          value="id"
          lang="id"
          aria-label="Bahasa Indonesia"
          aria-pressed={language === "id"}
        >
          ID
        </button>

        <button
          type="submit"
          name="language"
          value="en"
          lang="en"
          aria-label="English"
          aria-pressed={language === "en"}
        >
          EN
        </button>
      </form>
    </header>
  );
}

export function Footer({ language = "id" }: ChromeProps) {
  const year = new Intl.DateTimeFormat(
    language === "en" ? "en-GB" : "id-ID",
    {
      year: "numeric",
      timeZone: "Asia/Jakarta",
    },
  ).format(new Date());

  return (
    <footer className="footer shell">
      <span>© {year} Zulfan Lutfiansyah</span>

      <a
        href="https://zulfanlutfi.cv/"
        target="_blank"
        rel="noreferrer"
      >
        {tr(language, "Portofolio", "Portfolio")}
        <ArrowUpRight size={15} aria-hidden="true" />
      </a>
    </footer>
  );
}