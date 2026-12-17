"use client";

import { useActionState, useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { signIn } from "../app/actions";
import styles from "../app/login/login.module.css";
import { tr, type Language } from "../lib/language";
import { ActionProgress } from "./action-progress";

type LoginFormProps = {
  configured: boolean;
  language?: Language;
};

export function LoginForm({
  configured,
  language = "id",
}: LoginFormProps) {
  const [state, action, pending] = useActionState(signIn, {});
  const [visible, setVisible] = useState(false);

  const pendingTitle = tr(language, "Sedang masuk…", "Signing in…");

  const passwordLabel = visible
    ? tr(language, "Sembunyikan kata sandi", "Hide password")
    : tr(language, "Tampilkan kata sandi", "Show password");

  return (
    <>
      <ActionProgress
        pending={pending}
        title={pendingTitle}
        description={tr(
          language,
          "Kami sedang memeriksa akunmu.",
          "We’re checking your account.",
        )}
      />

      <form action={action} className={styles.form} aria-busy={pending}>
        {!configured && (
          <p className={styles.notice} role="status">
            <Info size={17} aria-hidden="true" />
            {tr(
              language,
              "Login belum aktif. Hubungkan Supabase untuk mengaktifkannya.",
              "Sign-in is unavailable until Supabase is connected.",
            )}
          </p>
        )}

        <div className={styles.field}>
          <label htmlFor="login-email">Email</label>

          <div className={styles.inputWrap}>
            <Mail className={styles.fieldIcon} size={18} aria-hidden="true" />

            <input
              id="login-email"
              type="email"
              name="email"
              autoComplete="username"
              placeholder={tr(language, "nama@email.com", "name@email.com")}
              maxLength={254}
              required
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="login-password">
            {tr(language, "Kata sandi", "Password")}
          </label>

          <div className={styles.inputWrap}>
            <LockKeyhole
              className={styles.fieldIcon}
              size={18}
              aria-hidden="true"
            />

            <input
              id="login-password"
              className={styles.passwordInput}
              type={visible ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className={styles.reveal}
              onClick={() => setVisible((value) => !value)}
              aria-label={passwordLabel}
              aria-controls="login-password"
            >
              {visible ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {!pending && state.error && (
          <p className={styles.error} role="alert">
            {state.error}
          </p>
        )}

        <button
          type="submit"
          className={styles.submit}
          disabled={!configured || pending}
        >
          <span>{pending ? pendingTitle : tr(language, "Masuk", "Sign in")}</span>
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </form>
    </>
  );
}