"use client";

import {
  startTransition as startReactTransition,
  useEffect,
  useId,
  useState,
  useTransition,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import {
  createMatchAction,
  deleteMatchAction,
  finishMatchAction,
  updateFinishedMatchScoreAction,
} from "@/modules/matches/actions";
import type { Match } from "@/types/database";

interface AdminMatchesModuleProps {
  matches: Match[];
  onNotify: (type: "success" | "error", text: string) => void;
}

function formatAdminDateTime(iso: string): string {
  try {
    const d = new Date(iso);
    const datePart = new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "America/Mexico_City",
    }).format(d);
    const timePart = new Intl.DateTimeFormat("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "America/Mexico_City",
    }).format(d);
    return `${datePart} • ${timePart} HRS`;
  } catch {
    return iso;
  }
}

export function AdminMatchesModule({
  matches,
  onNotify,
}: AdminMatchesModuleProps) {
  const [isPending, startTransition] = useTransition();

  const [opponent, setOpponent] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("20:00");
  const [matchday, setMatchday] = useState("");
  const [isHome, setIsHome] = useState(true);

  useEffect(() => {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    startReactTransition(() => {
      setDate((prev) => prev || `${yyyy}-${mm}-${dd}`);
    });
  }, []);

  const [showFinished, setShowFinished] = useState(false);
  const [scoreModal, setScoreModal] = useState<{
    mode: "finish" | "edit";
    match: Match;
  } | null>(null);
  const [homeScore, setHomeScore] = useState("0");
  const [awayScore, setAwayScore] = useState("0");
  const [summary, setSummary] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const modalTitleId = useId();
  const opponentId = useId();
  const dateId = useId();
  const timeId = useId();
  const matchdayId = useId();

  const upcomingMatches = matches.filter((m) => m.status === "scheduled");
  const finishedMatches = matches
    .filter((m) => m.status === "finished")
    .sort(
      (a, b) =>
        new Date(b.kickoff_at).getTime() - new Date(a.kickoff_at).getTime(),
    );

  const handleCreateMatch = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await createMatchAction({
        opponent,
        date,
        time,
        matchday: matchday ? Number(matchday) : null,
        isHome,
      });

      if (!result.ok) {
        onNotify("error", result.error ?? "Error al crear partido.");
        return;
      }

      setOpponent("");
      setMatchday("");
      onNotify("success", result.message ?? "Próximo partido creado.");
    });
  };

  const openScoreModal = (mode: "finish" | "edit", match: Match) => {
    setHomeScore(String(match.home_score ?? 0));
    setAwayScore(String(match.away_score ?? 0));
    setSummary(match.summary ?? "");
    setScoreModal({ mode, match });
  };

  const handleSubmitScore = (event: React.FormEvent) => {
    event.preventDefault();
    if (!scoreModal) return;

    startTransition(async () => {
      const payload = {
        matchId: scoreModal.match.id,
        homeScore: Number(homeScore),
        awayScore: Number(awayScore),
        summary,
      };

      const result =
        scoreModal.mode === "finish"
          ? await finishMatchAction(payload)
          : await updateFinishedMatchScoreAction(payload);

      if (!result.ok) {
        onNotify("error", result.error ?? "No se pudo guardar el marcador.");
        return;
      }

      setScoreModal(null);
      onNotify("success", result.message ?? "Marcador guardado.");
    });
  };

  const handleDeleteMatch = (matchId: string) => {
    startTransition(async () => {
      const result = await deleteMatchAction(matchId);
      if (!result.ok) {
        onNotify("error", result.error ?? "No se pudo eliminar el partido.");
        return;
      }
      setConfirmDeleteId(null);
      onNotify("success", result.message ?? "Partido eliminado.");
    });
  };

  return (
    <section
      id="admin-partidos"
      className="glass-card scroll-mt-24 rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold text-white">
          Gestión de Partidos
        </h2>
        <span className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
          CONTROL DE CUENTA REGRESIVA
        </span>
      </div>

      {/* Add Upcoming Match Form */}
      <form
        onSubmit={handleCreateMatch}
        className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#1E5631]/45 bg-[#07130C]/90 p-4 md:grid-cols-12 md:items-end"
      >
        <div className="md:col-span-3">
          <label
            htmlFor={opponentId}
            className="block text-[10px] font-bold tracking-[0.14em] text-[#A3B8AC] uppercase"
          >
            RIVAL
          </label>
          <input
            id={opponentId}
            type="text"
            required
            value={opponent}
            onChange={(e) => setOpponent(e.target.value)}
            placeholder="Ej. Atlético Laguna"
            className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#0C1D14] px-3.5 py-2.5 text-xs text-white placeholder:text-[#A3B8AC]/50 focus:border-[#4ADE80] focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor={dateId}
            className="block text-[10px] font-bold tracking-[0.14em] text-[#A3B8AC] uppercase"
          >
            FECHA
          </label>
          <input
            id={dateId}
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#0C1D14] px-3 py-2.5 text-xs text-white focus:border-[#4ADE80] focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor={timeId}
            className="block text-[10px] font-bold tracking-[0.14em] text-[#A3B8AC] uppercase"
          >
            HORA
          </label>
          <input
            id={timeId}
            type="time"
            required
            value={time}
            onChange={(e) => setTime(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#0C1D14] px-3 py-2.5 text-xs text-white focus:border-[#4ADE80] focus:outline-none"
          />
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor={matchdayId}
            className="block text-[10px] font-bold tracking-[0.14em] text-[#A3B8AC] uppercase"
          >
            JORNADA / SEDE
          </label>
          <div className="mt-1.5 flex gap-1.5">
            <input
              id={matchdayId}
              type="number"
              min={1}
              max={99}
              value={matchday}
              onChange={(e) => setMatchday(e.target.value)}
              placeholder="J#"
              className="w-16 rounded-xl border border-[#1E5631]/60 bg-[#0C1D14] px-2.5 py-2.5 text-xs text-white placeholder:text-[#A3B8AC]/50 focus:border-[#4ADE80] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setIsHome((prev) => !prev)}
              className="flex-1 rounded-xl border border-[#1E5631]/60 bg-[#0C1D14] px-2.5 py-2.5 text-[11px] font-bold text-[#4ADE80]"
            >
              {isHome ? "Local" : "Visita"}
            </button>
          </div>
        </div>

        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#00A84F] px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.35)] transition hover:bg-[#16A34A] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Agregar Próximo Partido</span>
          </button>
        </div>
      </form>

      {/* Upcoming Matches List */}
      <div className="mt-4 space-y-2.5">
        {upcomingMatches.length === 0 ? (
          <p className="rounded-xl border border-[#1E5631]/30 bg-[#07130C]/60 px-4 py-5 text-center text-xs text-[#A3B8AC]">
            No hay próximos partidos programados en la base de datos.
          </p>
        ) : (
          upcomingMatches.map((match, idx) => (
            <div
              key={match.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E5631]/45 bg-[#07130C]/85 px-4 py-3.5"
            >
              <div>
                <p className="text-[10px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
                  {idx === 0
                    ? `ACTIVO EN CUENTA REGRESIVA • J${match.matchday ?? "-"}`
                    : `PROGRAMADO • J${match.matchday ?? "-"}`}
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-white">
                  {match.is_home
                    ? `Mosquitos Laguna vs ${match.opponent}`
                    : `${match.opponent} vs Mosquitos Laguna`}
                </p>
                <p className="mt-0.5 text-xs text-[#A3B8AC]">
                  {formatAdminDateTime(match.kickoff_at)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => openScoreModal("finish", match)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#4ADE80]/45 bg-[#00A84F]/15 px-3.5 py-2 text-xs font-bold text-[#4ADE80] transition hover:bg-[#00A84F]/25"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Marcar como Finalizado</span>
                </button>

                {confirmDeleteId === match.id ? (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleDeleteMatch(match.id)}
                    className="rounded-full bg-rose-600 px-3 py-2 text-[11px] font-bold text-white"
                  >
                    Confirmar
                  </button>
                ) : (
                  <button
                    type="button"
                    aria-label={`Eliminar partido vs ${match.opponent}`}
                    onClick={() => setConfirmDeleteId(match.id)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-rose-500/35 bg-rose-500/10 text-rose-300 transition hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Collapsible Finished Matches */}
      <div className="mt-5 border-t border-[#1E5631]/35 pt-4">
        <button
          type="button"
          aria-expanded={showFinished}
          onClick={() => setShowFinished((prev) => !prev)}
          className="inline-flex items-center gap-2 text-xs font-bold text-[#A3B8AC] transition hover:text-white"
        >
          <span>Partidos Finalizados ({finishedMatches.length})</span>
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform",
              showFinished && "rotate-180 text-[#4ADE80]",
            )}
            aria-hidden="true"
          />
        </button>

        <AnimatePresence>
          {showFinished && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-3 space-y-2 overflow-hidden"
            >
              {finishedMatches.length === 0 ? (
                <p className="text-xs text-[#A3B8AC]">
                  Aún no hay partidos finalizados registrados.
                </p>
              ) : (
                finishedMatches.map((match) => (
                  <div
                    key={match.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E5631]/35 bg-[#07130C]/70 px-4 py-3"
                  >
                    <div>
                      <p className="text-xs font-extrabold text-white">
                        {match.is_home
                          ? `Mosquitos ${match.home_score ?? 0} - ${match.away_score ?? 0} ${match.opponent}`
                          : `${match.opponent} ${match.home_score ?? 0} - ${match.away_score ?? 0} Mosquitos`}
                      </p>
                      <p className="text-[11px] text-[#A3B8AC]">
                        {formatAdminDateTime(match.kickoff_at)}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openScoreModal("edit", match)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#1E5631]/65 bg-[#0C1D14] px-3 py-1.5 text-[11px] font-semibold text-white hover:border-[#4ADE80]/50"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>Editar marcador</span>
                      </button>
                      {confirmDeleteId === match.id ? (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleDeleteMatch(match.id)}
                          className="rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white"
                        >
                          Confirmar
                        </button>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Eliminar partido finalizado vs ${match.opponent}`}
                          onClick={() => setConfirmDeleteId(match.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-rose-500/35 bg-rose-500/10 text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Score Modal */}
      <Modal
        open={Boolean(scoreModal)}
        onClose={() => setScoreModal(null)}
        titleId={modalTitleId}
        maxWidthClass="max-w-md"
      >
        {scoreModal && (
          <form onSubmit={handleSubmitScore}>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
              {scoreModal.mode === "finish"
                ? "Finalizar Encuentro"
                : "Editar Marcador"}
            </p>
            <h3
              id={modalTitleId}
              className="mt-1 text-xl font-extrabold text-white"
            >
              {scoreModal.match.is_home
                ? `Mosquitos Laguna vs ${scoreModal.match.opponent}`
                : `${scoreModal.match.opponent} vs Mosquitos Laguna`}
            </h3>

            <div className="mt-5 grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                  {scoreModal.match.is_home
                    ? "Goles Mosquitos (Local)"
                    : `Goles ${scoreModal.match.opponent} (Local)`}
                </label>
                <input
                  type="number"
                  min={0}
                  max={99}
                  required
                  value={homeScore}
                  onChange={(e) => setHomeScore(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3.5 py-2.5 text-center text-lg font-extrabold text-white focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                  {scoreModal.match.is_home
                    ? `Goles ${scoreModal.match.opponent} (Visita)`
                    : "Goles Mosquitos (Visita)"}
                </label>
                <input
                  type="number"
                  min={0}
                  max={99}
                  required
                  value={awayScore}
                  onChange={(e) => setAwayScore(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3.5 py-2.5 text-center text-lg font-extrabold text-white focus:border-[#4ADE80] focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                Resumen breve (opcional)
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Ej. Victoria sólida con goles en el segundo tiempo."
                className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3.5 py-2.5 text-xs text-white focus:border-[#4ADE80] focus:outline-none"
              />
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setScoreModal(null)}
                className="rounded-full border border-[#1E5631]/60 bg-[#07130C] px-4 py-2 text-xs font-semibold text-[#A3B8AC]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-full bg-[#00A84F] px-5 py-2 text-xs font-bold text-white hover:bg-[#16A34A] disabled:opacity-60"
              >
                {isPending ? "Guardando..." : "Guardar Marcador"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}
