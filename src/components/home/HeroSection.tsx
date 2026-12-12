"use client";

import { useId, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useSmoothScroll } from "@/components/layout/SmoothScrollProvider";

const DEFAULT_HERO_BADGE_TEXT =
  "TEMPORADA 2026 • ESTADIO TERRITORIO SANTOS MOSQUITOS";

interface HeroSectionProps {
  heroImageUrl?: string | null;
  heroBadgeText?: string | null;
}

export function HeroSection({
  heroImageUrl = null,
  heroBadgeText = DEFAULT_HERO_BADGE_TEXT,
}: HeroSectionProps) {
  const badgeText = heroBadgeText?.trim() || DEFAULT_HERO_BADGE_TEXT;
  const sectionRef = useRef<HTMLElement>(null);
  const grainFilterId = useId();
  const { scrollTo } = useSmoothScroll();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const backdropY = useTransform(scrollYProgress, [0, 1], ["0%", "14%"]);
  const backdropScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.35]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative isolate flex min-h-screen w-full items-end justify-start overflow-hidden pt-28 pb-16"
    >
      {/* Capa 1 (z-0): Custom Hero Image or Dark Emerald Atmospheric Fallback */}
      <motion.div
        aria-hidden="true"
        style={{ y: backdropY, scale: backdropScale }}
        className="pointer-events-none absolute inset-0 z-0"
      >
        {heroImageUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={heroImageUrl}
            alt="Club Mosquitos Laguna"
            className="pointer-events-none h-full w-full object-cover object-center select-none"
          />
        ) : (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 68% 60% at 72% 38%, rgba(0, 168, 79, 0.24) 0%, rgba(10, 28, 18, 0.45) 45%, transparent 78%)",
            }}
          />
        )}
      </motion.div>

      {/* Capa 2 (z-10): Stadium Floodlight Beams, Film Grain, Lower-Left Contrast & Bottom Blend */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      >
        {/* Concentrated lower-left vignette so center/right artwork stays clearly visible */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 62% 58% at 14% 88%, rgba(4, 11, 7, 0.88) 0%, rgba(4, 11, 7, 0.48) 44%, transparent 78%)",
          }}
        />

        {/* Stadium Volumetric Floodlight Beams */}
        <motion.div
          animate={{ opacity: [0.5, 0.78, 0.5] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute inset-0"
        >
          <div
            className="pointer-events-none absolute -top-24 left-[14%] h-[78vh] w-[42vw] -rotate-12 blur-2xl"
            style={{
              background:
                "linear-gradient(180deg, rgba(74, 222, 128, 0.14) 0%, rgba(0, 168, 79, 0.06) 45%, transparent 85%)",
            }}
          />
          <div
            className="pointer-events-none absolute -top-28 right-[8%] h-[82vh] w-[44vw] rotate-12 blur-2xl"
            style={{
              background:
                "linear-gradient(180deg, rgba(220, 252, 231, 0.08) 0%, rgba(0, 168, 79, 0.09) 42%, transparent 82%)",
            }}
          />
          <div
            className="pointer-events-none absolute -top-20 left-1/2 h-[68vh] w-[36vw] -translate-x-1/2 blur-3xl"
            style={{
              background:
                "radial-gradient(ellipse at top, rgba(74, 222, 128, 0.14) 0%, transparent 72%)",
            }}
          />
        </motion.div>

        {/* Subtle Editorial Film Grain Overlay */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.04] mix-blend-overlay">
          <filter id={grainFilterId}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${grainFilterId})`} />
        </svg>

        {/* Smooth bottom edge fusion into Matches section */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#040B07] via-[#040B07]/70 to-transparent" />
      </div>

      {/* Capa 3 (z-20): Hero Content */}
      <motion.div
        style={{ opacity: contentOpacity }}
        className="relative z-20 mx-auto w-full max-w-6xl px-4 sm:px-6"
      >
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex max-w-full items-center gap-2 rounded-2xl border border-[#1E5631]/60 bg-[#0A1811]/85 px-3 py-1.5 backdrop-blur-sm sm:rounded-full sm:px-3.5"
          >
            <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-[#4ADE80] shadow-[0_0_10px_#4ADE80]" />
            <span className="text-[10px] leading-snug font-bold tracking-[0.11em] text-[#4ADE80] uppercase sm:text-[11px] sm:tracking-[0.14em]">
              {badgeText}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.7,
              delay: 0.1,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="font-old-english mt-5 text-4xl leading-[1.08] text-white drop-shadow-[0_0_26px_rgba(74,222,128,0.38)] sm:text-5xl md:text-6xl lg:text-[4.5rem]"
          >
            <span className="block">Por Ti Todo</span>
            <span className="block">Sin Ti Nada</span>
            <span className="mt-1.5 block text-2xl text-white/95 sm:text-3xl md:text-4xl lg:text-[2.65rem]">
              Club Mosquitos Laguna
            </span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: "easeOut" }}
            className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5"
          >
            <motion.a
              href="#boletos"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={(event) => {
                event.preventDefault();
                scrollTo("#boletos");
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#00A84F] px-6 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(0,168,79,0.45)] transition-colors hover:bg-[#16A34A] sm:w-auto"
            >
              <span>Comprar Boletos</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </motion.a>

            <motion.a
              href="#partidos"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={(event) => {
                event.preventDefault();
                scrollTo("#partidos");
              }}
              className="inline-flex w-full items-center justify-center rounded-full border border-[#1E5631]/70 bg-[#0C1D14]/85 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-[#4ADE80]/60 hover:bg-[#0F2218] sm:w-auto"
            >
              Ver Próximo Partido
            </motion.a>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
