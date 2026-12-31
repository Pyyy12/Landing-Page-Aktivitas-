"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type MouseEvent,
  type ReactNode,
} from "react";

const PageMotionContext = createContext<((href: string) => boolean) | null>(
  null,
);

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

type PendingNavigation = {
  from: string;
  exit: Animation;
  recovery: number;
};

export function PageMotion({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const previousPathname = useRef(pathname);
  const pending = useRef<PendingNavigation | null>(null);

  useLayoutEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;

    const current = pending.current;

    if (current && current.from !== pathname) {
      window.clearTimeout(current.recovery);
      current.exit.cancel();
      pending.current = null;
    }

    if (window.matchMedia(reducedMotionQuery).matches) return;

    const entry = document.querySelector("main")?.animate?.(
      [{ opacity: 0.76 }, { opacity: 1 }],
      {
        duration: 260,
        easing: "cubic-bezier(.2,.65,.3,1)",
      },
    );

    return () => entry?.cancel();
  }, [pathname]);

  useEffect(() => {
    return () => {
      const current = pending.current;
      if (!current) return;

      window.clearTimeout(current.recovery);
      pending.current = null;
      current.exit.cancel();
    };
  }, []);

  function navigate(href: string) {
    const current = new URL(window.location.href);
    const destination = new URL(href, current);

    if (destination.origin !== current.origin) return false;

    const reducedMotion = window.matchMedia(reducedMotionQuery).matches;
    const target = destination.pathname + destination.search + destination.hash;
    const samePage =
      destination.pathname === current.pathname &&
      destination.search === current.search;

    if (samePage) {
      const section = destination.hash
        ? document.getElementById(
            decodeURIComponent(destination.hash.slice(1)),
          )
        : null;

      if (destination.hash && !section) return false;

      if (destination.href !== current.href) {
        window.history.pushState(null, "", target);
      }

      const behavior = reducedMotion ? "instant" : "smooth";

      if (section) {
        if (!section.hasAttribute("tabindex") && section.tabIndex < 0) {
          section.setAttribute("tabindex", "-1");
        }

        section.focus({ preventScroll: true });
        section.scrollIntoView({ behavior, block: "start" });
      } else {
        window.scrollTo({ top: 0, behavior });
      }

      return true;
    }

    const main = document.querySelector("main");

    if (
      reducedMotion ||
      !main?.animate ||
      destination.pathname === current.pathname
    ) {
      return false;
    }

    if (pending.current) return true;

    const exit = main.animate(
      [{ opacity: 1 }, { opacity: 0.84 }],
      {
        duration: 130,
        easing: "ease-out",
        fill: "forwards",
      },
    );

    const navigation: PendingNavigation = {
      from: pathname,
      exit,
      recovery: window.setTimeout(() => {
        if (pending.current !== navigation) return;

        pending.current = null;
        exit.cancel();
      }, 2400),
    };

    pending.current = navigation;

    void exit.finished.then(
      () => {
        if (pending.current === navigation) router.push(target);
      },
      () => {},
    );

    return true;
  }

  return (
    <PageMotionContext.Provider value={navigate}>
      {children}
    </PageMotionContext.Provider>
  );
}

type MotionLinkProps = Omit<
  ComponentPropsWithoutRef<typeof Link>,
  "href" | "onClick"
> & {
  href: string;
};

export function MotionLink({ href, ...props }: MotionLinkProps) {
  const navigate = useContext(PageMotionContext);

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    const { target } = event.currentTarget;

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      (target && target !== "_self") ||
      event.currentTarget.hasAttribute("download")
    ) {
      return;
    }

    if (navigate?.(href)) event.preventDefault();
  }

  return <Link {...props} href={href} onClick={handleClick} />;
}