"use client";

import { useLayoutEffect, useRef } from "react";
import styles from "./site-intro.module.css";

const storageKey = "jurnal-aktivitas:site-intro";
const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

export function SiteIntro() {
  const introRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const intro = introRef.current;

    if (
      !intro ||
      window.location.pathname !== "/" ||
      window.location.hash ||
      window.matchMedia(reducedMotionQuery).matches
    ) {
      return;
    }

    try {
      if (window.sessionStorage.getItem(storageKey) === "seen") return;
      window.sessionStorage.setItem(storageKey, "seen");
    } catch {
      // Intro masih bisa berjalan jika penyimpanan browser diblokir.
    }

    intro.dataset.active = "true";
  }, []);

  return (
    <div ref={introRef} className={styles.intro} aria-hidden="true">
      <div className={styles.identity}>
        <div className={styles.mark}>Z</div>
        <div className={styles.name}>Jurnal Aktivitas</div>
        <div className={styles.line} />
      </div>
    </div>
  );
}