"use client";

import { useId, useMemo, useRef, useState, useTransition } from "react";
import { Pencil, Search, Trash2, Upload, UserPlus } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import {
  createPlayerAction,
  deleteGalleryPhotoAction,
  deletePlayerAction,
  updatePlayerAction,
  uploadGalleryPhotoAction,
} from "@/modules/squad/actions";
import type { GalleryPhoto, Player } from "@/types/database";

const MAX_CLUB_MEDIA_BYTES = 8 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

interface AdminSquadModuleProps {
  players: Player[];
  galleryPhotos: GalleryPhoto[];
  onNotify: (type: "success" | "error", text: string) => void;
}

export function AdminSquadModule({
  players,
  galleryPhotos,
  onNotify,
}: AdminSquadModuleProps) {
  const [isPending, startTransition] = useTransition();
  const [playerModal, setPlayerModal] = useState<
    | { mode: "create" }
    | { mode: "edit"; player: Player }
    | null
  >(null);

  const [name, setName] = useState("");
  const [jerseyNumber, setJerseyNumber] = useState("10");
  const [role, setRole] = useState<"player" | "coach">("player");
  const [bio, setBio] = useState("");
  const [confirmDeletePlayerId, setConfirmDeletePlayerId] = useState<
    string | null
  >(null);
  const [squadSearch, setSquadSearch] = useState("");

  const jerseyFileRef = useRef<HTMLInputElement>(null);
  const galleryFileRef = useRef<HTMLInputElement>(null);
  const modalTitleId = useId();
  const squadSearchId = useId();

  const filteredPlayers = useMemo(() => {
    const query = squadSearch.trim().toLowerCase();
    if (!query) return players;
    return players.filter(
      (player) =>
        player.name.toLowerCase().includes(query) ||
        (player.jersey_number !== null &&
          String(player.jersey_number).includes(query)) ||
        (player.bio?.toLowerCase().includes(query) ?? false),
    );
  }, [players, squadSearch]);

  const validateImageFile = (file: File): string | null => {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      return "Formato no permitido. Usa únicamente JPG, PNG o WebP.";
    }
    if (file.size > MAX_CLUB_MEDIA_BYTES) {
      return "La imagen supera el límite máximo permitido de 8 MB.";
    }
    return null;
  };

  const openCreatePlayer = () => {
    setName("");
    setJerseyNumber("10");
    setRole("player");
    setBio("");
    setPlayerModal({ mode: "create" });
  };

  const openEditPlayer = (player: Player) => {
    setName(player.name);
    setJerseyNumber(
      player.jersey_number !== null ? String(player.jersey_number) : "",
    );
    setRole(player.role);
    setBio(player.bio ?? "");
    setPlayerModal({ mode: "edit", player });
  };

  const handleSubmitPlayer = (event: React.FormEvent) => {
    event.preventDefault();
    if (!playerModal) return;

    if (playerModal.mode === "create") {
      const file = jerseyFileRef.current?.files?.[0];
      if (file && file.size > 0) {
        const validationError = validateImageFile(file);
        if (validationError) {
          onNotify("error", validationError);
          return;
        }
      }
    }

    startTransition(async () => {
      if (playerModal.mode === "create") {
        const formData = new FormData();
        formData.set("name", name);
        formData.set("role", role);
        formData.set("jerseyNumber", jerseyNumber.trim());
        formData.set("bio", bio);
        const file = jerseyFileRef.current?.files?.[0];
        if (file && file.size > 0) {
          formData.set("jerseyFile", file);
        }

        const result = await createPlayerAction(formData);
        if (!result.ok) {
          onNotify("error", result.error ?? "No se pudo agregar el jugador.");
          return;
        }
        onNotify("success", result.message ?? "Jugador agregado.");
      } else {
        const parsedJersey =
          jerseyNumber.trim() === "" ? null : Number(jerseyNumber);
        const result = await updatePlayerAction({
          id: playerModal.player.id,
          name,
          jerseyNumber: parsedJersey,
          role,
          bio,
        });
        if (!result.ok) {
          onNotify("error", result.error ?? "No se pudo editar el jugador.");
          return;
        }
        onNotify("success", result.message ?? "Jugador actualizado.");
      }

      setPlayerModal(null);
    });
  };

  const handleDeletePlayer = (id: string) => {
    startTransition(async () => {
      const result = await deletePlayerAction(id);
      if (!result.ok) {
        onNotify("error", result.error ?? "No se pudo eliminar el jugador.");
        return;
      }
      setConfirmDeletePlayerId(null);
      onNotify("success", result.message ?? "Jugador eliminado.");
    });
  };

  const handleGalleryUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      onNotify("error", validationError);
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.set("file", file);
      const result = await uploadGalleryPhotoAction(formData);
      if (!result.ok) {
        onNotify("error", result.error ?? "No se pudo subir la foto.");
        return;
      }
      onNotify("success", result.message ?? "Foto agregada a la galería.");
    });
  };

  const handleDeletePhoto = (id: string) => {
    startTransition(async () => {
      const result = await deleteGalleryPhotoAction(id);
      if (!result.ok) {
        onNotify("error", result.error ?? "No se pudo eliminar la foto.");
        return;
      }
      onNotify("success", result.message ?? "Foto eliminada.");
    });
  };

  return (
    <section
      id="admin-jugadores"
      className="glass-card scroll-mt-24 rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-extrabold text-white">
          Gestión de Plantilla y Galería
        </h2>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCreatePlayer}
            className="inline-flex items-center gap-2 rounded-full border border-[#4ADE80]/45 bg-[#00A84F]/15 px-4 py-2 text-xs font-bold text-[#4ADE80] transition hover:bg-[#00A84F]/25"
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Agregar jugador</span>
          </button>

          <input
            ref={galleryFileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleGalleryUpload}
            className="sr-only"
          />
          <button
            type="button"
            disabled={isPending}
            onClick={() => galleryFileRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full border border-[#1E5631]/75 bg-[#07130C] px-4 py-2 text-xs font-bold text-white transition hover:border-[#4ADE80]/60 disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
            <span>Subir foto</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Active Squad */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
              PLANTILLA ACTIVA ({players.length} REGISTROS)
            </p>
            <div className="relative">
              <label htmlFor={squadSearchId} className="sr-only">
                Buscar jugador o dorsal
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A3B8AC]"
                aria-hidden="true"
              />
              <input
                id={squadSearchId}
                type="search"
                value={squadSearch}
                onChange={(e) => setSquadSearch(e.target.value)}
                placeholder="Buscar jugador o dorsal..."
                className="w-48 rounded-full border border-[#1E5631]/60 bg-[#07130C] py-1.5 pr-3 pl-8 text-xs text-white placeholder:text-[#A3B8AC]/60 focus:border-[#4ADE80] focus:outline-none"
              />
            </div>
          </div>

          <div
            data-lenis-prevent
            className="custom-scrollbar mt-3 max-h-[540px] space-y-2.5 overflow-y-auto overscroll-contain pr-2"
          >
            {filteredPlayers.length === 0 ? (
              <p className="rounded-xl border border-[#1E5631]/30 bg-[#07130C]/60 px-4 py-5 text-center text-xs text-[#A3B8AC]">
                {players.length === 0
                  ? "No hay jugadores registrados en `players`."
                  : "Ningún jugador coincide con tu búsqueda."}
              </p>
            ) : (
              filteredPlayers.map((player) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#1E5631]/40 bg-[#07130C]/85 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="text-sm font-extrabold text-[#4ADE80] tabular-nums">
                      {player.jersey_number !== null
                        ? `#${player.jersey_number}`
                        : "DT"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        {player.name}
                      </p>
                      {(player.bio || player.role === "coach") && (
                        <p className="truncate text-[11px] text-[#A3B8AC]">
                          {player.bio ?? "Director Técnico"}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditPlayer(player)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#1E5631]/70 bg-[#0C1D14] px-3 py-1.5 text-[11px] font-semibold text-white hover:border-[#4ADE80]/50"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      <span>Editar dorsal</span>
                    </button>

                    {confirmDeletePlayerId === player.id ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleDeletePlayer(player.id)}
                        className="rounded-full bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white"
                      >
                        Confirmar
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Eliminar a ${player.name}`}
                        onClick={() => setConfirmDeletePlayerId(player.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-rose-500/35 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Gallery Photos */}
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#A3B8AC] uppercase">
            FOTOS DE GALERÍA ({galleryPhotos.length}) · MÁX. 8 MB
          </p>

          <div className="mt-3 grid grid-cols-2 gap-3">
            {galleryPhotos.length === 0 ? (
              <div className="col-span-2 rounded-xl border border-[#1E5631]/30 bg-[#07130C]/60 px-4 py-10 text-center text-xs text-[#A3B8AC]">
                Usa el botón &ldquo;Subir foto&rdquo; para cargar imágenes de la
                galería del club (JPG/PNG/WebP, máx. 8 MB).
              </div>
            ) : (
              galleryPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="group relative h-32 overflow-hidden rounded-xl border border-[#1E5631]/45 bg-[#07130C]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.image_url}
                    alt={photo.caption ?? "Foto de galería del club"}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    disabled={isPending}
                    aria-label="Eliminar foto de galería"
                    onClick={() => handleDeletePhoto(photo.id)}
                    className="absolute top-2 right-2 flex h-7 w-7 items-center justify-center rounded-full border border-rose-500/50 bg-[#040B07]/85 text-rose-300 transition hover:bg-rose-600 hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit Player Modal */}
      <Modal
        open={Boolean(playerModal)}
        onClose={() => setPlayerModal(null)}
        titleId={modalTitleId}
        maxWidthClass="max-w-md"
      >
        {playerModal && (
          <form onSubmit={handleSubmitPlayer}>
            <h3
              id={modalTitleId}
              className="text-xl font-extrabold text-white"
            >
              {playerModal.mode === "create"
                ? "Agregar Jugador / DT"
                : "Editar Dorsal y Datos"}
            </h3>

            <div className="mt-4 space-y-3.5">
              <div>
                <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                  Nombre
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Diego Salinas"
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3.5 py-2.5 text-sm text-white focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                    {role === "coach"
                      ? "Dorsal (opcional DT)"
                      : "Número de Dorsal"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={999}
                    required={role === "player"}
                    value={jerseyNumber}
                    onChange={(e) => setJerseyNumber(e.target.value)}
                    placeholder={role === "coach" ? "Opcional" : "10"}
                    className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                    Rol
                  </label>
                  <select
                    value={role}
                    onChange={(e) => {
                      const nextRole = e.target.value as "player" | "coach";
                      setRole(nextRole);
                      if (nextRole === "coach" && jerseyNumber === "10") {
                        setJerseyNumber("");
                      }
                    }}
                    className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3 py-2.5 text-sm text-white"
                  >
                    <option value="player">Jugador</option>
                    <option value="coach">Director Técnico</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                  Posición / Bio (opcional)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Ej. Mediocampista ofensivo"
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              {playerModal.mode === "create" && (
                <div>
                  <label className="block text-[10px] font-bold tracking-wider text-[#A3B8AC] uppercase">
                    Imagen de camiseta (opcional · máx. 8 MB)
                  </label>
                  <input
                    ref={jerseyFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="mt-1.5 block w-full text-xs text-[#A3B8AC] file:mr-3 file:rounded-full file:border-0 file:bg-[#00A84F]/20 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[#4ADE80]"
                  />
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPlayerModal(null)}
                className="rounded-full border border-[#1E5631]/60 bg-[#07130C] px-4 py-2 text-xs font-semibold text-[#A3B8AC]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded-full bg-[#00A84F] px-5 py-2 text-xs font-bold text-white hover:bg-[#16A34A] disabled:opacity-60"
              >
                {isPending ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </section>
  );
}
