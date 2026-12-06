"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, Ticket } from "lucide-react";
import { useSmoothScroll } from "@/components/layout/SmoothScrollProvider";

export function HeroSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const { scrollTo } = useSmoothScroll();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  const backdropY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const backdropScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.3]);

  return (
    <section
      id="hero"
      ref={sectionRef}
      className="relative flex min-h-[100dvh] items-center overflow-hidden pt-28 pb-20"
    >
      {/* Parallax stadium & player silhouette backdrop (ready to swap for /public/images/hero-player.jpg) */}
      <motion.div
        style={{ y: backdropY, scale: backdropScale }}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 68% 36%, rgba(0, 168, 79, 0.28) 0%, rgba(10, 24, 17, 0.65) 38%, rgba(4, 11, 7, 0.98) 76%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(to bottom, rgba(4,11,7,0.35) 0%, rgba(4,11,7,0.72) 68%, #040B07 100%), repeating-linear-gradient(90deg, rgba(74, 222, 128, 0.04) 0px, rgba(74, 222, 128, 0.04) 1px, transparent 1px, transparent 96px)",
          }}
        />

        {/* Atmospheric stadium floodlight & footballer silhouette placeholder */}
        <svg
          viewBox="0 0 1200 800"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full opacity-55"
        >
          <defs>
            <radialGradient id="stadiumGlow" cx="72%" cy="32%" r="48%">
              <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.34" />
              <stop offset="45%" stopColor="#00A84F" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#040B07" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="playerShade" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#16A34A" stopOpacity="0.45" />
              <stop offset="45%" stopColor="#0C1D14" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#040B07" stopOpacity="0.98" />
            </linearGradient>
          </defs>

          <rect width="1200" height="800" fill="url(#stadiumGlow)" />

          {/* Stadium arcs */}
          <ellipse
            cx="600"
            cy="770"
            rx="720"
            ry="180"
            stroke="#1E5631"
            strokeOpacity="0.35"
            strokeWidth="2"
          />
          <ellipse
            cx="600"
            cy="770"
            rx="520"
            ry="120"
            stroke="#4ADE80"
            strokeOpacity="0.14"
            strokeWidth="1.5"
          />

          {/* Footballer silhouette on right flank */}
          <g transform="translate(650 115)">
            <circle cx="195" cy="92" r="46" fill="url(#playerShade)" />
            <path
              d="M148 156C165 138 228 138 248 156L305 228L276 268L244 232L252 385L302 580L252 595L204 425L156 595L106 580L148 378L138 244L98 296L64 268L148 156Z"
              fill="url(#playerShade)"
              stroke="#4ADE80"
              strokeOpacity="0.24"
              strokeWidth="2"
            />
            <circle
              cx="116"
              cy="568"
              r="22"
              fill="#0A1811"
              stroke="#4ADE80"
              strokeOpacity="0.45"
              strokeWidth="2"
            />
          </g>
        </svg>

        <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#040B07] via-[#040B07]/75 to-transparent" />
      </motion.div>

      <motion.div
        style={{ opacity: contentOpacity }}
        className="mx-auto w-full max-w-6xl px-4 sm:px-6"
      >
        <div className="max-w-3xl">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="inline-flex items-center gap-2.5 rounded-full border border-[#1E5631]/60 bg-[#0A1811]/85 px-4 py-1.5 backdrop-blur-sm"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#4ADE80] shadow-[0_0_10px_#4ADE80]" />
            <span className="text-[11px] font-bold tracking-[0.16em] text-[#4ADE80] uppercase">
              TEMPORADA 2026 • ESTADIO TERRITORIO SANTOS MOSQUITOS
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="font-old-english mt-6 text-4xl leading-[1.08] text-white drop-shadow-[0_0_28px_rgba(0,168,79,0.55)] sm:text-6xl lg:text-[4.25rem]"
          >
            POR TI TODO SIN TI NADA CLUB MOSQUITOS LAGUNA
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.2, ease: "easeOut" }}
            className="mt-5 max-w-xl text-sm leading-relaxed text-[#A3B8AC] sm:text-base"
          >
            Vive cada jornada desde la tribuna esmeralda. Consulta los próximos
            encuentros, sigue la tabla general y asegura tu acceso oficial al
            Territorio Santos Mosquitos.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.3, ease: "easeOut" }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <motion.a
              href="#boletos"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={(event) => {
                event.preventDefault();
                scrollTo("#boletos");
              }}
              className="inline-flex items-center gap-2.5 rounded-full bg-[#00A84F] px-6 py-3.5 text-sm font-bold text-white shadow-[0_0_28px_rgba(0,168,79,0.45)] transition-colors hover:bg-[#16A34A]"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>Comprar Boletos</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </motion.a>

            <motion.a
              href="#abonos"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              onClick={(event) => {
                event.preventDefault();
                scrollTo("#abonos");
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[#1E5631]/70 bg-[#0C1D14]/80 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:border-[#4ADE80]/60 hover:bg-[#0F2218]"
            >
              <span>Ver Abonos</span>
            </motion.a>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
