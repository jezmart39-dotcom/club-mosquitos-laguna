"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  type ReactNode,
} from "react";
import { MotionConfig } from "framer-motion";

const NAVBAR_OFFSET_PX = 96;

function clearDocumentScrollLock() {
  if (typeof document === "undefined") return;
  document.documentElement.style.overflow = "";
  document.body.style.overflow = "";
}

export function scrollToTargetNative(target: string | number | HTMLElement) {
  clearDocumentScrollLock();

  if (typeof target === "number") {
    window.scrollTo({ top: Math.max(0, target), behavior: "smooth" });
    return;
  }

  const resolvedTarget =
    typeof target === "string"
      ? document.getElementById(target.replace(/^#/, ""))
      : target;

  if (!resolvedTarget) return;

  const offsetTop = Math.max(
    0,
    resolvedTarget.getBoundingClientRect().top +
      window.scrollY -
      NAVBAR_OFFSET_PX,
  );
  window.scrollTo({ top: offsetTop, behavior: "smooth" });
}

interface SmoothScrollContextValue {
  scrollTo: (target: string | number | HTMLElement) => void;
}

const SmoothScrollContext = createContext<SmoothScrollContextValue>({
  scrollTo: () => {},
});

export function useSmoothScroll() {
  return useContext(SmoothScrollContext);
}

export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    clearDocumentScrollLock();

    return () => {
      clearDocumentScrollLock();
    };
  }, []);

  const scrollTo = useCallback((target: string | number | HTMLElement) => {
    scrollToTargetNative(target);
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
      <SmoothScrollContext.Provider value={{ scrollTo }}>
        {children}
      </SmoothScrollContext.Provider>
    </MotionConfig>
  );
}
