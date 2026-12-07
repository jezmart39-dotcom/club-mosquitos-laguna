"use client";

import { useId, useState, useTransition } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import {
  createStandingTeamAction,
  deleteStandingTeamAction,
  updateClubRecordAction,
  updateStandingRowAction,
} from "@/modules/standings/actions";
import type { Standing } from "@/types/database";

interface AdminStandingsModuleProps {
  standings: Standing[];
  onNotify: (type: "success" | "error", text: string) => void;
}

interface RowDraft {
  position: string;
  teamName: string;
  goalsFor: string;
  points: string;
}

export function AdminStandingsModule({
  standings,
  onNotify,
}: AdminStandingsModuleProps) {
  const [isPending, startTransition] = useTransition();
  const ourClub = standings.find((s) => s.is_our_team) ?? standings[0] ?? null;

  const [wins, setWins] = useState(String(ourClub?.wins ?? 0));
  const [draws, setDraws] = useState(String(ourClub?.draws ?? 0));
  const [losses, setLosses] = useState(String(ourClub?.losses ?? 0));

  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newPos, setNewPos] = useState(String(standings.length + 1));
  const [newTeam, setNewTeam] = useState("");
  const [newGf, setNewGf] = useState("0");
  const [newPts, setNewPts] = useState("0");

  const addModalTitleId = useId();

  const getDraft = (row: Standing): RowDraft =>
    drafts[row.id] ?? {
      position: String(row.position),
      teamName: row.team_name,
      goalsFor: String(row.goals_for),
      points: String(row.points),
    };

  const updateDraftField = (
    row: Standing,
    field: keyof RowDraft,
    value: string,
  ) => {
    const current = getDraft(row);
    setDrafts((prev) => ({
      ...prev,
      [row.id]: { ...current, [field]: value },
    }));
  };

  const handleSaveRecord = (event: React.FormEvent) => {
    event.preventDefault();
    if (!ourClub) return;

    startTransition(async () => {
      const result = await updateClubRecordAction({
        teamId: ourClub.id,
        wins: Number(wins),
        draws: Number(draws),
        losses: Number(losses),
      });

      if (!result.ok) {
        onNotify("error", result.error ?? "Error al guardar V/E/D.");
        return;
      }

      onNotify("success", result.message ?? "Récord V/E/D actualizado.");
    });
  };

  const handleSaveRow = (row: Standing) => {
    const draft = getDraft(row);
    startTransition(async () => {
      const result = await updateStandingRowAction({
        id: row.id,
        position: Number(draft.position),
        teamName: draft.teamName,
        goalsFor: Number(draft.goalsFor),
        points: Number(draft.points),
      });

      if (!result.ok) {
        onNotify("error", result.error ?? "No se pudo actualizar la fila.");
        return;
      }

      onNotify("success", result.message ?? "Fila actualizada.");
    });
  };

  const handleCreateTeam = (event: React.FormEvent) => {
    event.preventDefault();
    startTransition(async () => {
      const result = await createStandingTeamAction({
        position: Number(newPos),
        teamName: newTeam,
        goalsFor: Number(newGf),
        points: Number(newPts),
      });

      if (!result.ok) {
        onNotify("error", result.error ?? "No se pudo agregar el equipo.");
        return;
      }

      setNewTeam("");
      setAddModalOpen(false);
      onNotify("success", result.message ?? "Equipo agregado.");
    });
  };

  const handleDeleteTeam = (id: string) => {
    startTransition(async () => {
      const result = await deleteStandingTeamAction(id);
      if (!result.ok) {
        onNotify("error", result.error ?? "No se pudo eliminar el equipo.");
        return;
      }
      onNotify("success", result.message ?? "Equipo eliminado.");
    });
  };

  return (
    <section
      id="admin-tabla"
      className="glass-card scroll-mt-24 rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-white">
            Editor de Tabla de Posiciones
          </h2>
          <p className="mt-1 text-xs text-[#A3B8AC]">
            Actualiza Posición, V/E/D de Mosquitos Laguna, GF y PTS inline.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-[#1E5631]/75 bg-[#07130C] px-4 py-2 text-xs font-bold text-white transition hover:border-[#4ADE80]/60"
        >
          <Plus className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
          <span>Agregar equipo de la liga</span>
        </button>
      </div>

      {/* V / E / D inline editor for our club */}
      {ourClub && (
        <form
          onSubmit={handleSaveRecord}
          className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1E5631]/45 bg-[#07130C]/85 px-4 py-3.5"
        >
          <div className="flex flex-wrap items-center gap-5">
            <label className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#4ADE80] uppercase">
              <span>VICTORIAS (V)</span>
              <input
                type="number"
                min={0}
                max={99}
                value={wins}
                onChange={(e) => setWins(e.target.value)}
                className="w-16 rounded-lg border border-[#1E5631]/65 bg-[#0C1D14] px-2.5 py-1.5 text-center text-sm font-extrabold text-white focus:border-[#4ADE80] focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#A3B8AC] uppercase">
              <span>EMPATES (E)</span>
              <input
                type="number"
                min={0}
                max={99}
                value={draws}
                onChange={(e) => setDraws(e.target.value)}
                className="w-16 rounded-lg border border-[#1E5631]/65 bg-[#0C1D14] px-2.5 py-1.5 text-center text-sm font-extrabold text-white focus:border-[#4ADE80] focus:outline-none"
              />
            </label>

            <label className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-[#A3B8AC] uppercase">
              <span>DERROTAS (D)</span>
              <input
                type="number"
                min={0}
                max={99}
                value={losses}
                onChange={(e) => setLosses(e.target.value)}
                className="w-16 rounded-lg border border-[#1E5631]/65 bg-[#0C1D14] px-2.5 py-1.5 text-center text-sm font-extrabold text-white focus:border-[#4ADE80] focus:outline-none"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#00A84F] px-4 py-2 text-xs font-bold text-white hover:bg-[#16A34A] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Guardar V/E/D</span>
          </button>
        </form>
      )}

      {/* Inline League Standings Table (NO goal difference) */}
      <div className="custom-scrollbar mt-5 overflow-x-auto rounded-2xl border border-[#1E5631]/40 bg-[#07130C]/75">
        <table className="w-full min-w-[600px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#1E5631]/40 text-[10px] font-bold tracking-[0.14em] text-[#A3B8AC] uppercase">
              <th scope="col" className="px-4 py-3.5">
                POSICIÓN
              </th>
              <th scope="col" className="px-4 py-3.5">
                EQUIPO
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                GOLES ANOTADOS (GF)
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                PUNTOS (PTS)
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                ACCIONES
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E5631]/25">
            {standings.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-6 text-center text-xs text-[#A3B8AC]"
                >
                  Aún no hay equipos registrados en la tabla `standings`.
                </td>
              </tr>
            ) : (
              standings.map((row) => {
                const draft = getDraft(row);
                return (
                  <tr
                    key={row.id}
                    className={cn(
                      row.is_our_team && "bg-[#00A84F]/10",
                    )}
                  >
                    <td className="px-4 py-2.5">
                      <input
                        type="number"
                        min={1}
                        max={99}
                        aria-label={`Posición de ${row.team_name}`}
                        value={draft.position}
                        onChange={(e) =>
                          updateDraftField(row, "position", e.target.value)
                        }
                        className="w-14 rounded-lg border border-[#1E5631]/55 bg-[#0C1D14] px-2 py-1.5 text-center font-bold text-white focus:border-[#4ADE80] focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        aria-label={`Nombre de equipo ${row.team_name}`}
                        value={draft.teamName}
                        onChange={(e) =>
                          updateDraftField(row, "teamName", e.target.value)
                        }
                        className={cn(
                          "w-full rounded-lg border bg-[#0C1D14] px-3 py-1.5 font-bold focus:border-[#4ADE80] focus:outline-none",
                          row.is_our_team
                            ? "border-[#4ADE80]/50 text-[#4ADE80]"
                            : "border-[#1E5631]/55 text-white",
                        )}
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        max={999}
                        aria-label={`Goles anotados de ${row.team_name}`}
                        value={draft.goalsFor}
                        onChange={(e) =>
                          updateDraftField(row, "goalsFor", e.target.value)
                        }
                        className="w-16 rounded-lg border border-[#1E5631]/55 bg-[#0C1D14] px-2 py-1.5 text-right font-bold text-white focus:border-[#4ADE80] focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        max={999}
                        aria-label={`Puntos de ${row.team_name}`}
                        value={draft.points}
                        onChange={(e) =>
                          updateDraftField(row, "points", e.target.value)
                        }
                        className="w-16 rounded-lg border border-[#1E5631]/55 bg-[#0C1D14] px-2 py-1.5 text-right font-extrabold text-[#4ADE80] focus:border-[#4ADE80] focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleSaveRow(row)}
                          className="rounded-full border border-[#4ADE80]/40 bg-[#00A84F]/15 px-3 py-1.5 text-[11px] font-bold text-[#4ADE80] hover:bg-[#00A84F]/25"
                        >
                          Guardar
                        </button>
                        {!row.is_our_team && (
                          <button
                            type="button"
                            disabled={isPending}
                            aria-label={`Eliminar ${row.team_name}`}
                            onClick={() => handleDeleteTeam(row.id)}
                            className="flex h-7 w-7 items-center justify-center rounded-full border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Add Team Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        titleId={addModalTitleId}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleCreateTeam}>
          <h3 id={addModalTitleId} className="text-xl font-extrabold text-white">
            Agregar Equipo de la Liga
          </h3>

          <div className="mt-4 space-y-3.5">
            <div>
              <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                Nombre del Equipo
              </label>
              <input
                type="text"
                required
                value={newTeam}
                onChange={(e) => setNewTeam(e.target.value)}
                placeholder="Ej. Guerreros del Norte"
                className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3.5 py-2.5 text-sm text-white focus:border-[#4ADE80] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                  Posición
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={newPos}
                  onChange={(e) => setNewPos(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                  GF
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={newGf}
                  onChange={(e) => setNewGf(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                  PTS
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={newPts}
                  onChange={(e) => setNewPts(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3 py-2.5 text-sm text-white"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="rounded-full border border-[#1E5631]/60 bg-[#07130C] px-4 py-2 text-xs font-semibold text-[#A3B8AC]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-full bg-[#00A84F] px-5 py-2 text-xs font-bold text-white hover:bg-[#16A34A] disabled:opacity-60"
            >
              {isPending ? "Guardando..." : "Agregar Equipo"}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
