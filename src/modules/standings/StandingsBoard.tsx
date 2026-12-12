"use client";

import { useId } from "react";
import { motion } from "framer-motion";
import { Shield } from "lucide-react";
import { ClubCrest } from "@/components/ui/ClubCrest";
import { cn } from "@/lib/utils";
import type { Standing } from "@/types/database";

interface StandingsBoardProps {
  standings: Standing[];
  ourClub: Standing | null;
}

const STAT_CONTAINER_VARIANTS = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const STAT_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function StandingsBoard({ standings, ourClub }: StandingsBoardProps) {
  const tableHeadingId = useId();
  const tableCaptionId = useId();

  const stats = [
    { label: "VICTORIAS (V)", value: ourClub?.wins ?? 0 },
    { label: "EMPATES (E)", value: ourClub?.draws ?? 0 },
    { label: "DERROTAS (D)", value: ourClub?.losses ?? 0 },
  ];

  return (
    <section
      id="tabla"
      className="scroll-mt-28 mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="mb-8"
      >
        <h2
          id={tableHeadingId}
          className="font-old-english text-3xl leading-tight text-white drop-shadow-[0_0_20px_rgba(0,168,79,0.28)] sm:text-4xl md:text-5xl"
        >
          Posición en la Tabla
        </h2>
        <p className="mt-1.5 text-sm text-[#A3B8AC]">
          Rendimiento actual de Club Mosquitos Laguna y clasificación general de
          la liga.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[4fr_6fr]">
        {/* Left block: Club Mosquitos Laguna highlight & V/E/D cards */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="glass-card relative flex flex-col justify-between overflow-hidden rounded-2xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-14 -top-14 h-40 w-40 rounded-full bg-[#00A84F]/18 blur-3xl"
          />

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              {ourClub?.logo_url ? (
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#1E5631]/60 bg-[#07130C] p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={ourClub.logo_url}
                    alt={ourClub.team_name}
                    className="h-full w-full object-contain"
                  />
                </span>
              ) : (
                <ClubCrest size="md" />
              )}
              <div>
                <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
                  POSICIÓN ACTUAL
                </p>
                <h3 className="text-lg font-extrabold text-white">
                  {ourClub?.team_name ?? "Club Mosquitos Laguna"}
                </h3>
              </div>
            </div>

            <span className="text-4xl font-black tracking-tight text-[#4ADE80] drop-shadow-[0_0_20px_rgba(74,222,128,0.45)] sm:text-5xl">
              #{ourClub?.position ?? 2}
            </span>
          </div>

          <motion.div
            variants={STAT_CONTAINER_VARIANTS}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.35 }}
            className="mt-7 grid grid-cols-3 gap-3"
          >
            {stats.map((stat) => (
              <motion.div
                key={stat.label}
                variants={STAT_ITEM_VARIANTS}
                className="flex flex-col items-center justify-center rounded-xl border border-[#1E5631]/40 bg-[#07130C]/90 px-2.5 py-4 text-center"
              >
                <span className="text-[10px] font-semibold tracking-[0.12em] text-[#A3B8AC] uppercase">
                  {stat.label}
                </span>
                <span className="mt-1.5 text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
                  {stat.value}
                </span>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>

        {/* Right block: League General Table (NO goal difference) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
          className="glass-card overflow-hidden rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.45)]"
        >
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={tableHeadingId}
            className="custom-scrollbar overflow-x-auto"
          >
            <table className="w-full min-w-[340px] border-collapse text-left sm:min-w-[460px]">
              <caption id={tableCaptionId} className="sr-only">
                Clasificación general de la liga con posición, equipo, goles
                anotados y puntos.
              </caption>
              <thead>
                <tr className="border-b border-[#1E5631]/40 bg-[#07130C]/75 text-[10px] font-bold tracking-[0.1em] text-[#A3B8AC] uppercase sm:text-[11px] sm:tracking-[0.12em]">
                  <th scope="col" className="px-3 py-3 sm:px-5 sm:py-4">
                    POSICIÓN
                  </th>
                  <th scope="col" className="px-3 py-3 sm:px-4 sm:py-4">
                    EQUIPO
                  </th>
                  <th scope="col" className="px-3 py-3 text-right sm:px-4 sm:py-4">
                    GOLES ANOTADOS (GF)
                  </th>
                  <th scope="col" className="px-3 py-3 text-right sm:px-5 sm:py-4">
                    PUNTOS (PTS)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E5631]/25 text-xs sm:text-sm">
                {standings.map((team) => {
                  const highlight = team.is_our_team;
                  return (
                    <tr
                      key={team.id}
                      className={cn(
                        "transition-colors",
                        highlight
                          ? "bg-[#00A84F]/15 shadow-[inset_0_0_24px_rgba(0,168,79,0.2)]"
                          : "hover:bg-[#0F2218]/65",
                      )}
                    >
                      <td
                        className={cn(
                          "px-3 py-3 font-bold tabular-nums sm:px-5 sm:py-3.5",
                          highlight ? "text-[#4ADE80]" : "text-[#A3B8AC]",
                        )}
                      >
                        {team.position}
                      </td>
                      <th
                        scope="row"
                        className={cn(
                          "px-3 py-3 font-bold sm:px-4 sm:py-3.5",
                          highlight ? "text-white" : "text-white/90",
                        )}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          {team.logo_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={team.logo_url}
                              alt={`Escudo de ${team.team_name}`}
                              className="h-7 w-7 shrink-0 rounded-full border border-[#1E5631]/55 bg-[#07130C] object-contain p-0.5"
                            />
                          ) : highlight ? (
                            <ClubCrest size="sm" className="h-7 w-7" />
                          ) : (
                            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#1E5631]/45 bg-[#07130C] text-[#A3B8AC]/70">
                              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          )}
                          <span>{team.team_name}</span>
                        </span>
                      </th>
                      <td
                        className={cn(
                          "px-4 py-3.5 text-right font-semibold tabular-nums",
                          highlight ? "text-white" : "text-[#A3B8AC]",
                        )}
                      >
                        {team.goals_for}
                      </td>
                      <td
                        className={cn(
                          "px-5 py-3.5 text-right font-extrabold tabular-nums",
                          highlight ? "text-[#4ADE80]" : "text-white",
                        )}
                      >
                        {team.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
