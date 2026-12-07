"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import Lenis from "lenis";
import { MotionConfig } from "framer-motion";

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

interface SmoothScrollContextValue {
  scrollTo: (target: string | number | HTMLElement) => void;
  acquireScrollLock: () => () => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
  acquireScrollLock: () => () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const lockCountRef = useRef(0);

  useEffect(() => {
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    lockCountRef.current = 0;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      allowNestedScroll: true,
      prevent: (node) => Boolean(node.closest("[data-lenis-prevent]")),
    });

    lenisRef.current = lenis;
    window.__lenis = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
      window.__lenis = undefined;
      lockCountRef.current = 0;
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, []);

  const acquireScrollLock = useCallback(() => {
    lockCountRef.current += 1;
    if (lockCountRef.current === 1) {
      lenisRef.current?.stop();
    }

    let released = false;
    return () => {
      if (released) return;
      released = true;
      lockCountRef.current = Math.max(0, lockCountRef.current - 1);
      if (lockCountRef.current === 0) {
        lenisRef.current?.start();
      }
    };
  }, []);

  const scrollTo = useCallback((target: string | number | HTMLElement) => {
    const resolvedTarget =
      typeof target === "string"
        ? document.getElementById(target.replace(/^#/, ""))
        : target;

    if (resolvedTarget === null || resolvedTarget === undefined) return;

    const lenis = lenisRef.current;
    if (lenis) {
      lockCountRef.current = 0;
      lenis.start();
      lenis.scrollTo(resolvedTarget, {
        offset: -96,
        immediate: false,
      });
      return;
    }

    if (resolvedTarget instanceof HTMLElement) {
      resolvedTarget.scrollIntoView({ behavior: "smooth", block: "start" });
    } else if (typeof resolvedTarget === "number") {
      window.scrollTo({ top: resolvedTarget, behavior: "smooth" });
    }
  }, []);

  useEffect(() => {
    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;

      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;

      const section = document.getElementById(href.slice(1));
      if (!section) return;

      event.preventDefault();
      scrollTo(section);
      window.history.replaceState(null, "", href);
    };

    document.addEventListener("click", handleAnchorClick);
    return () => document.removeEventListener("click", handleAnchorClick);
  }, [scrollTo]);

  return (
    <MotionConfig reducedMotion="user">
      <SmoothScrollContext.Provider value={{ scrollTo, acquireScrollLock }}>
        {children}
      </SmoothScrollContext.Provider>
    </MotionConfig>
  );
}
