import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { redirect } from "next/navigation";
import { getLanguage } from "../language-actions";
import { Brand } from "../../components/site-chrome";
import { LoginForm } from "../../components/login-form";
import { supabaseConfig } from "../../lib/config";
import { tr } from "../../lib/language";
import { adminSession } from "../../lib/supabase";
import styles from "./login.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getLanguage();

  return {
    title: tr(language, "Masuk", "Sign in"),
    robots: { index: false, follow: false },
  };
}

export default async function Login() {
  const [language, session] = await Promise.all([
    getLanguage(),
    adminSession(),
  ]);

  if (session) redirect("/admin");

  const configured = Boolean(supabaseConfig());

  return (
    <>
      <header className={`shell ${styles.header}`}>
        <Brand language={language} />

        <Link href="/" className={styles.back}>
          <ArrowLeft size={16} aria-hidden="true" />
          {tr(language, "Kembali ke beranda", "Back to home")}
        </Link>
      </header>

      <main className={`shell ${styles.page}`}>
        <section className={styles.panel} aria-labelledby="login-title">
          <div className={styles.photo}>
            <Image
              src="/photos/studio.jpg"
              alt=""
              fill
              sizes="(max-width: 660px) 100vw, 440px"
              unoptimized
            />
          </div>

          <div className={styles.content}>
            <h1 id="login-title">
              {tr(language, "Masuk admin", "Admin sign-in")}
            </h1>

            <p className={styles.intro}>
              {tr(
                language,
                "Masuk untuk mengelola catatan dan foto di jurnal.",
                "Sign in to manage the journal’s notes and photos."
              )}
            </p>

            <LoginForm configured={configured} language={language} />
          </div>
        </section>
      </main>
    </>
  );
}