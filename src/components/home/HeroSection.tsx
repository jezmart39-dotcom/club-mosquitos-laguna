"use client";

import { useId, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useSmoothScroll } from "@/components/layout/SmoothScrollProvider";

interface HeroSectionProps {
  heroImageUrl?: string | null;
}

export function HeroSection({ heroImageUrl = null }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const grainFilterId = useId();
  const { scrollTo } = useSmoothScroll();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const backdropY = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);
  const backdropScale = useTransform(scrollYProgress, [0, 1], [1, 1.06]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.35]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative flex min-h-[100dvh] items-end justify-start overflow-x-clip pt-28 pb-16"
    >
      {/* Parallax background image or dark atmospheric backdrop with seamless bottom mask */}
      <div
        aria-hidden="true"
        style={{
          maskImage:
            "linear-gradient(to bottom, black 0%, black 74%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 0%, black 74%, transparent 100%)",
        }}
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <motion.div
          style={{ y: backdropY, scale: backdropScale }}
          className="pointer-events-none absolute inset-0"
        >
          {heroImageUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={heroImageUrl}
              alt=""
              className="pointer-events-none h-full w-full object-cover object-top select-none sm:object-center"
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

          {/* Cinematic dark gradient protecting lower-left Old English title & CTAs */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: heroImageUrl
                ? "linear-gradient(90deg, rgba(4, 11, 7, 0.9) 0%, rgba(4, 11, 7, 0.62) 42%, rgba(4, 11, 7, 0.18) 100%)"
                : "linear-gradient(90deg, rgba(4, 11, 7, 0.72) 0%, rgba(4, 11, 7, 0.38) 46%, transparent 90%)",
            }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 75% 65% at 15% 84%, rgba(4, 11, 7, 0.78) 0%, rgba(4, 11, 7, 0.2) 55%, transparent 80%)",
            }}
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#040B07] via-[#040B07]/60 to-transparent" />
        </motion.div>
      </div>

      {/* Stadium Volumetric Floodlight Beams fading cleanly before section edge */}
      <motion.div
        aria-hidden="true"
        animate={{ opacity: [0.55, 0.82, 0.55] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        style={{
          maskImage:
            "linear-gradient(to bottom, black 0%, black 70%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 0%, black 70%, transparent 100%)",
        }}
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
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

      {/* Subtle Editorial Film Grain Overlay fading smoothly into page background */}
      <svg
        aria-hidden="true"
        style={{
          maskImage:
            "linear-gradient(to bottom, black 0%, black 70%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 0%, black 70%, transparent 100%)",
        }}
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.04] mix-blend-overlay"
      >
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

      <motion.div
        style={{ opacity: contentOpacity }}
        className="mx-auto w-full max-w-6xl px-4 sm:px-6"
      >
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex items-center gap-2 rounded-full border border-[#1E5631]/60 bg-[#0A1811]/85 px-3.5 py-1.5 backdrop-blur-sm"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#4ADE80] shadow-[0_0_10px_#4ADE80]" />
            <span className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
              TEMPORADA 2026 • ESTADIO TERRITORIO SANTOS MOSQUITOS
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
            className="font-old-english mt-5 text-5xl leading-[1.06] text-white drop-shadow-[0_0_26px_rgba(74,222,128,0.38)] sm:text-6xl lg:text-[4.5rem]"
          >
            <span className="block">Por Ti Todo</span>
            <span className="block">Sin Ti Nada</span>
            <span className="mt-1.5 block text-3xl text-white/95 sm:text-4xl lg:text-[2.65rem]">
              Club Mosquitos Laguna
            </span>
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.22, ease: "easeOut" }}
            className="mt-7 flex flex-wrap items-center gap-3.5"
          >
            <motion.a
              href="#boletos"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={(event) => {
                event.preventDefault();
                scrollTo("#boletos");
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#00A84F] px-6 py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(0,168,79,0.45)] transition-colors hover:bg-[#16A34A]"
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
              className="inline-flex items-center rounded-full border border-[#1E5631]/70 bg-[#0C1D14]/85 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-[#4ADE80]/60 hover:bg-[#0F2218]"
            >
              Ver Próximo Partido
            </motion.a>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
