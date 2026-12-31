"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import styles from "./site-intro.module.css";

const homeStorageKey = "jurnal-aktivitas:site-intro";
const loginStorageKey = "jurnal-aktivitas:login-intro";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

export function SiteIntro() {
  const pathname = usePathname();
  const introRef = useRef<HTMLDivElement>(null);
  const playedIntros = useRef(new Set<string>());

  useLayoutEffect(() => {
    const intro = introRef.current;
    const isHome = pathname === "/";
    const isLogin = pathname === "/login";

    if (
      !intro ||
      (!isHome && !isLogin) ||
      (isHome && window.location.hash) ||
      window.matchMedia(reducedMotionQuery).matches
    ) {
      return;
    }

    const storageKey = isLogin ? loginStorageKey : homeStorageKey;

    if (playedIntros.current.has(storageKey)) return;

    try {
      if (window.sessionStorage.getItem(storageKey) === "seen") return;
      window.sessionStorage.setItem(storageKey, "seen");
    } catch {
      // Tetap tampil sekali pada halaman aplikasi jika storage diblokir.
    }

    playedIntros.current.add(storageKey);
    intro.dataset.active = "true";
  }, [pathname]);

  return (
    <div
      key={pathname}
      ref={introRef}
      className={styles.intro}
      aria-hidden="true"
    >
      <div className={styles.identity}>
        <div className={styles.mark}>Z</div>
        <div className={styles.name}>Jurnal Aktivitas</div>
        <div className={styles.line} />
      </div>
    </div>
  );
}