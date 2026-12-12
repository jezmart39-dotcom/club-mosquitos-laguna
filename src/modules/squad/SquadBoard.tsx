"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Shield, X } from "lucide-react";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { cn } from "@/lib/utils";
import type { GalleryPhoto, Player } from "@/types/database";
import { JerseyBackSvg } from "./JerseyBackSvg";

interface SquadBoardProps {
  players: Player[];
  galleryPhotos: GalleryPhoto[];
}

function toTitleCase(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

const BENTO_SPAN_PATTERN = [
  "md:col-span-7 h-56 sm:h-64",
  "md:col-span-5 h-56 sm:h-64",
  "md:col-span-5 h-52 sm:h-60",
  "md:col-span-7 h-52 sm:h-60",
] as const;

export function SquadBoard({ players, galleryPhotos }: SquadBoardProps) {
  const [hoveredPlayerId, setHoveredPlayerId] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<GalleryPhoto | null>(null);

  useEffect(() => {
    if (!hoveredPlayerId) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Element &&
        event.target.closest("[data-player-card]")
      ) {
        return;
      }
      setHoveredPlayerId(null);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [hoveredPlayerId]);

  useEffect(() => {
    if (!lightboxPhoto) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLightboxPhoto(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.documentElement.style.overflow = "";
      document.body.style.overflow = "";
    };
  }, [lightboxPhoto]);

  return (
    <section
      id="jugadores"
      className="scroll-mt-28 mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      {/* Header + DT Eric Mera badge */}
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"
      >
        <div>
          <h2 className="font-old-english text-3xl leading-tight text-white drop-shadow-[0_0_20px_rgba(0,168,79,0.28)] sm:text-4xl md:text-5xl">
            Jugadores
          </h2>
          <p className="mt-1.5 text-sm text-[#A3B8AC]">
            Plantilla oficial del Club Mosquitos Laguna.
          </p>
        </div>

        <div className="glass-card inline-flex items-center gap-3.5 self-start rounded-full border-[#1E5631]/60 px-5 py-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.4)] sm:self-auto">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#4ADE80]/40 bg-[#00A84F]/15 text-[#4ADE80]">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
              DIRECCIÓN TÉCNICA
            </p>
            <p className="text-sm font-extrabold text-white">DT: Eric Mera</p>
          </div>
        </div>
      </motion.div>

      {/* Players grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5">
        {players.map((player, index) => {
          const isHovered = hoveredPlayerId === player.id;
          const displayName = toTitleCase(player.name);

          return (
            <motion.div
              key={player.id}
              data-player-card
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.38,
                delay: Math.min(index * 0.03, 0.35),
                ease: "easeOut",
              }}
              onMouseEnter={() => setHoveredPlayerId(player.id)}
              onMouseLeave={() =>
                setHoveredPlayerId((prev) => (prev === player.id ? null : prev))
              }
              onClick={() => {
                if (
                  typeof window !== "undefined" &&
                  window.matchMedia("(pointer: coarse)").matches
                ) {
                  setHoveredPlayerId((prev) =>
                    prev === player.id ? null : player.id,
                  );
                }
              }}
              onFocus={() => setHoveredPlayerId(player.id)}
              onBlur={() =>
                setHoveredPlayerId((prev) => (prev === player.id ? null : prev))
              }
              tabIndex={0}
              className={cn(
                "glass-card group relative cursor-pointer rounded-2xl transition-all duration-200 outline-none",
                isHovered
                  ? "border-[#4ADE80]/70 bg-[#0F261A]/95 shadow-[0_0_32px_rgba(0,168,79,0.28)]"
                  : "hover:border-[#4ADE80]/45",
              )}
            >
              <SpotlightCard
                variant="emerald"
                className="flex h-full flex-col items-center p-4 text-center sm:p-5"
              >
                {/* Floating hover / tap pop-up */}
              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.94 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className={cn(
                      "pointer-events-none absolute -top-3 z-20 w-44 -translate-y-full rounded-xl border border-[#4ADE80]/60 bg-[#07130C]/95 px-3 py-2.5 text-center shadow-[0_14px_36px_rgba(0,0,0,0.75),0_0_24px_rgba(74,222,128,0.28)] backdrop-blur-md sm:left-1/2 sm:w-48 sm:-translate-x-1/2 sm:px-3.5",
                      index % 2 === 0
                        ? "left-0 sm:right-auto"
                        : "right-0 sm:right-auto",
                    )}
                  >
                    <p className="font-old-english text-lg leading-tight text-white">
                      {displayName}
                    </p>
                    <p className="mt-0.5 text-xs font-extrabold text-[#4ADE80]">
                      {player.jersey_number !== null
                        ? `Dorsal #${player.jersey_number}`
                        : "Dirección Técnica"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#A3B8AC]">
                      {player.bio ??
                        (player.role === "coach"
                          ? "Director Técnico"
                          : "Plantilla Oficial")}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.div
                animate={{ y: isHovered ? -3 : 0, scale: isHovered ? 1.05 : 1 }}
                transition={{ duration: 0.2 }}
                className="flex items-center justify-center rounded-xl border border-[#1E5631]/40 bg-[#07130C]/80 p-3"
              >
                <JerseyBackSvg
                  playerName={displayName}
                  jerseyNumber={player.jersey_number}
                  jerseyImageUrl={player.jersey_image_url}
                />
              </motion.div>

              <p className="font-old-english mt-4 text-xl leading-tight text-white sm:text-[1.35rem]">
                {displayName}
              </p>
              <span className="relative z-10 mt-1 text-sm font-extrabold text-[#4ADE80] tabular-nums">
                {player.jersey_number !== null
                  ? `#${player.jersey_number}`
                  : "DT"}
              </span>
              </SpotlightCard>
            </motion.div>
          );
        })}
      </div>

      {/* Team Gallery Bento Mosaic — renders ALL gallery_photos */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="mt-16"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <h3 className="font-old-english text-3xl leading-tight text-white drop-shadow-[0_0_20px_rgba(0,168,79,0.28)] sm:text-4xl md:text-5xl">
            Galería del Equipo
          </h3>
          <span className="text-xs font-medium text-[#A3B8AC]">
            Territorio Santos Mosquitos
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-12">
          {galleryPhotos.length > 0
            ? galleryPhotos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxPhoto(photo)}
                  aria-label={
                    photo.caption
                      ? `Ampliar fotografía: ${photo.caption}`
                      : `Ampliar fotografía ${idx + 1} de la galería`
                  }
                  className={cn(
                    "glass-card group relative cursor-zoom-in overflow-hidden rounded-2xl border border-[#1E5631]/40 text-left transition hover:border-[#4ADE80]/60",
                    BENTO_SPAN_PATTERN[idx % BENTO_SPAN_PATTERN.length],
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.image_url}
                    alt={
                      photo.caption ??
                      `Galería oficial Club Mosquitos Laguna ${idx + 1}`
                    }
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {photo.caption && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#040B07]/90 via-[#040B07]/50 to-transparent p-4">
                      <p className="text-xs font-medium text-white">
                        {photo.caption}
                      </p>
                    </div>
                  )}
                </button>
              ))
            : BENTO_SPAN_PATTERN.map((spanClass, idx) => (
                <div
                  key={`placeholder-${idx}`}
                  className={cn(
                    "glass-card relative overflow-hidden rounded-2xl border border-[#1E5631]/40",
                    spanClass,
                  )}
                >
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_50%_30%,rgba(0,168,79,0.12),rgba(7,19,12,0.92))] p-6 text-center">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1E5631]/50 bg-[#0C1D14] text-[#4ADE80]/60">
                      <Camera className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="text-xs font-medium text-[#A3B8AC]/80">
                      Espacio de galería oficial #{idx + 1}
                    </p>
                  </div>
                </div>
              ))}
        </div>
      </motion.div>

      {/* Gallery Lightbox */}
      <AnimatePresence>
        {lightboxPhoto && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Vista ampliada de fotografía"
            className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-8"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              onClick={() => setLightboxPhoto(null)}
              aria-hidden="true"
              className="fixed inset-0 overscroll-contain bg-[#040B07]/85 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              onClick={(event) => event.stopPropagation()}
              className="relative z-10 max-h-[85dvh] max-w-[95vw] overflow-hidden rounded-2xl border border-[#1E5631]/65 bg-[#07130C] shadow-[0_32px_90px_rgba(0,0,0,0.85),0_0_48px_rgba(0,168,79,0.2)] sm:max-h-[88dvh] sm:max-w-5xl"
            >
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Cerrar imagen ampliada"
                className="absolute top-3 right-3 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-[#1E5631]/70 bg-[#040B07]/80 text-white backdrop-blur-sm transition hover:border-[#4ADE80] hover:text-[#4ADE80]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>

              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lightboxPhoto.image_url}
                alt={
                  lightboxPhoto.caption ??
                  "Fotografía oficial Club Mosquitos Laguna"
                }
                className="max-h-[75dvh] w-auto max-w-full object-contain sm:max-h-[82dvh]"
              />

              {lightboxPhoto.caption && (
                <div className="border-t border-[#1E5631]/40 bg-[#07130C]/95 px-5 py-3">
                  <p className="text-xs font-medium text-white">
                    {lightboxPhoto.caption}
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
