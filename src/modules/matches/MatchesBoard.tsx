"use client";

import { startTransition, useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Calendar, History, MapPin, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Match } from "@/types/database";

interface MatchesBoardProps {
  upcomingMatch: Match | null;
  previousMatches: Match[];
}

type MatchPhase = "countdown" | "matchday" | "live";

interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  phase: MatchPhase;
}

type MatchOutcome = "Victoria" | "Empate" | "Derrota";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const MATCH_LIVE_WINDOW_MS = 90 * 60 * 1000;

function padTwo(value: number): string {
  return String(Math.max(0, value)).padStart(2, "0");
}

function computeCountdown(targetIso: string): CountdownParts {
  const rawDiffMs = new Date(targetIso).getTime() - Date.now();
  const diffMs = Math.max(0, rawDiffMs);
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  let phase: MatchPhase = "countdown";
  if (rawDiffMs <= 0 && rawDiffMs >= -MATCH_LIVE_WINDOW_MS) {
    phase = "live";
  } else if (rawDiffMs > 0 && rawDiffMs < ONE_DAY_MS) {
    phase = "matchday";
  }

  return {
    days: padTwo(days),
    hours: padTwo(hours),
    minutes: padTwo(minutes),
    seconds: padTwo(seconds),
    phase,
  };
}

function formatMatchDate(iso: string): string {
  try {
    const date = new Date(iso);
    const formattedDate = new Intl.DateTimeFormat("es-MX", {
      weekday: "long",
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "America/Mexico_City",
    }).format(date);
    const formattedTime = new Intl.DateTimeFormat("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "America/Mexico_City",
    }).format(date);
    return `${formattedDate.charAt(0).toUpperCase()}${formattedDate.slice(1)} • ${formattedTime} HRS`;
  } catch {
    return iso;
  }
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "America/Mexico_City",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function getOutcome(match: Match): MatchOutcome {
  const ourScore = match.home_score ?? 0;
  const oppScore = match.away_score ?? 0;

  if (ourScore > oppScore) return "Victoria";
  if (ourScore < oppScore) return "Derrota";
  return "Empate";
}

function getScorelineText(match: Match): string {
  const home = match.home_score ?? 0;
  const away = match.away_score ?? 0;
  return `Mosquitos ${home} - ${away} ${match.opponent}`;
}

function getOutcomeBadgeClasses(outcome: MatchOutcome): string {
  if (outcome === "Victoria") {
    return "border-[#4ADE80]/30 bg-[#00A84F]/15 text-[#4ADE80]";
  }
  if (outcome === "Empate") {
    return "border-amber-400/30 bg-amber-400/10 text-amber-300";
  }
  return "border-rose-400/30 bg-rose-500/10 text-rose-300";
}

function AnimatedDigit({ value, label }: { value: string; label: string }) {
  return (
    <div className="relative flex flex-col items-center justify-center rounded-xl border border-[#1E5631]/45 bg-[#07130C]/90 px-1.5 py-2.5 shadow-inner sm:px-4 sm:py-4">
      <div className="relative flex h-8 w-full items-center justify-center overflow-hidden sm:h-11">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-1/2 z-10 h-px bg-[#040B07]/70"
        />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ y: "65%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "-65%", opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="block text-xl font-extrabold tracking-tight text-white tabular-nums sm:text-4xl"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>
      <span className="mt-1 text-[9px] font-semibold tracking-[0.12em] text-[#A3B8AC] uppercase sm:text-[10px] sm:tracking-[0.16em]">
        {label}
      </span>
    </div>
  );
}

export function MatchesBoard({
  upcomingMatch,
  previousMatches,
}: MatchesBoardProps) {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [countdown, setCountdown] = useState<CountdownParts>({
    days: "--",
    hours: "--",
    minutes: "--",
    seconds: "--",
    phase: "countdown",
  });
  const historyPopupId = useId();

  useEffect(() => {
    if (!upcomingMatch) return;

    const update = () => {
      startTransition(() => {
        setCountdown(computeCountdown(upcomingMatch.match_date));
      });
    };

    const rafId = requestAnimationFrame(update);
    const timerId = window.setInterval(update, 1000);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearInterval(timerId);
    };
  }, [upcomingMatch]);

  useEffect(() => {
    if (!isHistoryOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsHistoryOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, [isHistoryOpen]);

  const homeTeamName = "Mosquitos Laguna";
  const awayTeamName = upcomingMatch?.opponent ?? "Rival";

  return (
    <section
      id="partidos"
      className="scroll-mt-28 relative mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      {/* Exterior click-away backdrop when the Previous Matches popup is open */}
      <AnimatePresence>
        {isHistoryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setIsHistoryOpen(false)}
            aria-hidden="true"
            className="fixed inset-0 z-30 bg-[#040B07]/65 backdrop-blur-[3px]"
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="mb-8"
      >
        <h2 className="font-old-english text-3xl leading-tight text-white drop-shadow-[0_0_20px_rgba(0,168,79,0.28)] sm:text-4xl md:text-5xl">
          Partidos - Próximos Partidos
        </h2>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[7fr_3fr]">
        {/* Left column (70%): Upcoming Match OR Animated Previous Matches Pop-up */}
        <div className={cn("relative", isHistoryOpen && "z-40")}>
          <AnimatePresence mode="wait">
            {isHistoryOpen ? (
              <motion.div
                key="history-popup"
                id={historyPopupId}
                role="dialog"
                aria-modal="false"
                aria-label="Historial completo de partidos anteriores"
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.98 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="glass-card relative flex h-full flex-col justify-between rounded-2xl border-[#4ADE80]/40 p-6 shadow-[0_24px_64px_rgba(0,0,0,0.72),0_0_40px_rgba(0,168,79,0.16)] sm:p-7"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E5631]/40 pb-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[#4ADE80]/30 bg-[#00A84F]/15 text-[#4ADE80]">
                        <History className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
                          Historial Oficial
                        </p>
                        <h3 className="text-lg font-bold text-white">
                          Resumen de Partidos Anteriores
                        </h3>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsHistoryOpen(false)}
                      aria-label="Cerrar historial y volver al próximo partido"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#1E5631]/60 bg-[#07130C] px-3.5 py-1.5 text-xs font-semibold text-[#A3B8AC] transition hover:border-[#4ADE80]/50 hover:text-white"
                    >
                      <span>Volver al Próximo Partido</span>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="custom-scrollbar mt-5 max-h-[340px] space-y-3 overflow-y-auto overscroll-contain pr-1">
                    {previousMatches.map((match, index) => {
                      const outcome = getOutcome(match);
                      return (
                        <motion.article
                          key={match.id}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.25, delay: index * 0.05 }}
                          className="rounded-xl border border-[#1E5631]/40 bg-[#07130C]/85 p-4 transition hover:border-[#4ADE80]/40"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold tracking-[0.12em] text-[#A3B8AC] uppercase">
                              PARTIDO ANTERIOR •{" "}
                              {formatShortDate(match.match_date)}
                            </span>
                            <span
                              className={cn(
                                "rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase",
                                getOutcomeBadgeClasses(outcome),
                              )}
                            >
                              {outcome}
                            </span>
                          </div>

                          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2">
                            <p className="text-base font-extrabold text-white sm:text-lg">
                              {getScorelineText(match)}
                            </p>
                            <span className="inline-flex items-center gap-1 text-xs text-[#A3B8AC]">
                              <MapPin
                                className="h-3.5 w-3.5 text-[#4ADE80]"
                                aria-hidden="true"
                              />
                              Estadio Territorio Santos Mosquitos
                            </span>
                          </div>
                        </motion.article>
                      );
                    })}
                  </div>
                </div>

                <p className="mt-4 text-center text-xs text-[#A3B8AC]">
                  Haz clic fuera de esta ventana o nuevamente en{" "}
                  <span className="font-semibold text-[#4ADE80]">
                    Partidos Anteriores
                  </span>{" "}
                  para regresar.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="upcoming-match"
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "glass-card relative overflow-hidden rounded-2xl p-6 sm:p-8",
                  countdown.phase === "matchday" || countdown.phase === "live"
                    ? "border-[#4ADE80]/60 shadow-[0_20px_55px_rgba(0,0,0,0.5),0_0_38px_rgba(0,168,79,0.24)]"
                    : "shadow-[0_20px_50px_rgba(0,0,0,0.45)]",
                )}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 left-1/2 h-52 w-80 -translate-x-1/2 rounded-full bg-[#00A84F]/15 blur-3xl"
                />

                {upcomingMatch ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {countdown.phase === "live" ? (
                          <span className="inline-flex items-center gap-2 rounded-full border border-[#4ADE80]/65 bg-[#00A84F]/25 px-3.5 py-1 text-[11px] font-extrabold tracking-[0.12em] text-[#4ADE80] uppercase shadow-[0_0_20px_rgba(74,222,128,0.35)]">
                            <span className="relative flex h-2 w-2">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ADE80] opacity-85" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4ADE80]" />
                            </span>
                            EN JUEGO
                          </span>
                        ) : countdown.phase === "matchday" ? (
                          <span className="inline-flex items-center gap-2 rounded-full border border-[#4ADE80]/55 bg-[#00A84F]/20 px-3.5 py-1 text-[11px] font-extrabold tracking-[0.12em] text-[#4ADE80] uppercase shadow-[0_0_20px_rgba(74,222,128,0.28)]">
                            <span className="relative flex h-2 w-2">
                              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#4ADE80] opacity-85" />
                              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4ADE80]" />
                            </span>
                            HOY SE JUEGA · DÍA DE PARTIDO
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-2 rounded-full border border-[#4ADE80]/30 bg-[#00A84F]/15 px-3.5 py-1 text-[11px] font-bold tracking-[0.12em] text-[#4ADE80] uppercase">
                            <Calendar
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            PRÓXIMO PARTIDO
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-medium text-[#A3B8AC]">
                        {formatMatchDate(upcomingMatch.match_date)}
                      </span>
                    </div>

                    <div className="mt-8 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center sm:gap-4">
                      <div className="flex flex-col items-center gap-2 sm:gap-2.5">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/images/escudo-mosquitos.png"
                          alt="Club Mosquitos Laguna"
                          className="h-14 w-14 object-contain drop-shadow-[0_6px_18px_rgba(0,0,0,0.45)] sm:h-20 sm:w-20"
                        />
                        <div>
                          <p className="text-xs font-bold text-white sm:text-base">
                            {homeTeamName}
                          </p>
                          <span className="text-[10px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase sm:text-[11px] sm:tracking-[0.16em]">
                            LOCAL
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-center gap-1 px-1 sm:px-2">
                        <span className="text-xl font-black tracking-widest text-white sm:text-3xl">
                          VS
                        </span>
                        <span className="max-w-[110px] text-[10px] leading-tight text-[#A3B8AC] sm:max-w-[160px] sm:text-[11px]">
                          Estadio Territorio Santos Mosquitos
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-2 sm:gap-2.5">
                        <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#1E5631]/60 bg-[#07130C] text-base font-extrabold text-[#A3B8AC] sm:h-20 sm:w-20 sm:text-xl">
                          {awayTeamName.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-white sm:text-base">
                            {awayTeamName}
                          </p>
                          <span className="text-[10px] font-bold tracking-[0.14em] text-[#A3B8AC] uppercase sm:text-[11px] sm:tracking-[0.16em]">
                            VISITANTE
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      aria-label="Cuenta regresiva para el próximo partido"
                      className="mt-7 grid grid-cols-4 gap-2 sm:mt-8 sm:gap-4"
                    >
                      <AnimatedDigit value={countdown.days} label="DÍAS" />
                      <AnimatedDigit value={countdown.hours} label="HORAS" />
                      <AnimatedDigit value={countdown.minutes} label="MIN" />
                      <AnimatedDigit value={countdown.seconds} label="SEG" />
                    </div>
                  </>
                ) : (
                  <p className="py-12 text-center text-sm text-[#A3B8AC]">
                    No hay próximos partidos programados en este momento.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right column (30%): Previous Matches clickable panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.55, delay: 0.08, ease: "easeOut" }}
          className={cn(
            "glass-card relative flex flex-col justify-between rounded-2xl p-5 shadow-[0_20px_50px_rgba(0,0,0,0.4)]",
            isHistoryOpen && "z-40 border-[#4ADE80]/50",
          )}
        >
          <div>
            <button
              type="button"
              aria-expanded={isHistoryOpen}
              aria-controls={historyPopupId}
              onClick={() => setIsHistoryOpen((prev) => !prev)}
              className="group flex w-full items-center justify-between gap-2 rounded-xl text-left transition"
            >
              <h3 className="text-base font-bold text-white transition-colors group-hover:text-[#4ADE80]">
                Partidos Anteriores
              </h3>
              <span className="rounded-full border border-[#1E5631]/60 bg-[#07130C] px-2.5 py-1 text-[10px] font-semibold tracking-wide text-[#4ADE80] transition group-hover:border-[#4ADE80]/60">
                {isHistoryOpen ? "Cerrar" : "Ver Más"}
              </span>
            </button>

            <div
              onClick={() => setIsHistoryOpen((prev) => !prev)}
              className="mt-4 cursor-pointer space-y-2.5"
            >
              {previousMatches.slice(0, 3).map((match) => {
                const outcome = getOutcome(match);
                return (
                  <div
                    key={match.id}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-[#1E5631]/40 bg-[#07130C]/85 px-3.5 py-3 transition hover:border-[#4ADE80]/45 hover:bg-[#0C1D14]"
                  >
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold tracking-[0.12em] text-[#4ADE80] uppercase">
                        FINALIZADO • {outcome.toUpperCase()}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-bold text-white">
                        {getScorelineText(match)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#A3B8AC]">
                        {formatShortDate(match.match_date)}
                      </p>
                    </div>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#1E5631]/60 bg-[#0C1D14] text-[#4ADE80] transition group-hover:border-[#4ADE80]/60 group-hover:bg-[#00A84F]/20">
                      <Search className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="mt-4 text-[11px] leading-relaxed text-[#A3B8AC]">
            Selecciona un marcador para abrir el resumen en ventana emergente.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
