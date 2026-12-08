"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon, RotateCcw, Upload } from "lucide-react";
import {
  resetHeroBannerAction,
  uploadHeroBannerAction,
} from "./hero-actions";

const MAX_HERO_IMAGE_BYTES = 8 * 1024 * 1024;

interface AdminHeroModuleProps {
  initialHeroUrl: string | null;
  onNotify: (type: "success" | "error", text: string) => void;
}

const ALLOWED_HERO_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export function AdminHeroModule({
  initialHeroUrl,
  onNotify,
}: AdminHeroModuleProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [heroUrl, setHeroUrl] = useState<string | null>(initialHeroUrl);
  const [isPending, startTransition] = useTransition();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_HERO_TYPES.has(file.type)) {
      onNotify("error", "Formato no permitido. Usa únicamente JPG, PNG o WebP.");
      return;
    }

    if (file.size > MAX_HERO_IMAGE_BYTES) {
      onNotify("error", "La imagen supera el máximo permitido de 8 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    startTransition(async () => {
      const result = await uploadHeroBannerAction(formData);
      if (!result.ok || !result.data) {
        onNotify(
          "error",
          result.error ?? "No se pudo subir la imagen del Hero.",
        );
        return;
      }

      setHeroUrl(result.data.heroImageUrl);
      onNotify(
        "success",
        result.message ?? "Foto principal del Hero actualizada.",
      );
      router.refresh();
    });
  };

  const handleReset = () => {
    startTransition(async () => {
      const result = await resetHeroBannerAction();
      if (!result.ok) {
        onNotify(
          "error",
          result.error ?? "No se pudo restablecer el fondo del Hero.",
        );
        return;
      }

      setHeroUrl(null);
      onNotify(
        "success",
        result.message ?? "Fondo por defecto del Hero restablecido.",
      );
      router.refresh();
    });
  };

  return (
    <section
      id="admin-hero"
      className="glass-card scroll-mt-24 rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
            PORTADA DEL SITIO PÚBLICO
          </span>
          <h2 className="mt-1 text-xl font-extrabold text-white">
            Banner Principal (Hero)
          </h2>
          <p className="mt-0.5 text-xs text-[#A3B8AC]">
            JPG, PNG o WebP (máximo 8 MB). Se aplica sobre los haces de luz de
            estadio en la pantalla inicial.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            disabled={isPending}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-full bg-[#00A84F] px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.35)] transition hover:bg-[#16A34A] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {isPending ? "Procesando..." : "Subir / Cambiar foto del Hero"}
            </span>
          </button>

          <button
            type="button"
            disabled={isPending || !heroUrl}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#1E5631]/65 bg-[#07130C] px-3.5 py-2 text-xs font-semibold text-[#A3B8AC] transition hover:border-[#4ADE80]/50 hover:text-white disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Restablecer fondo por defecto</span>
          </button>
        </div>
      </div>

      <div className="mt-5 overflow-hidden rounded-xl border border-[#1E5631]/45 bg-[#040B07]">
        {heroUrl ? (
          <div className="relative h-44 w-full sm:h-52">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={heroUrl}
              alt="Vista previa del Banner Principal"
              className="h-full w-full object-cover object-top sm:object-center"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#040B07]/90 via-[#040B07]/35 to-transparent" />
            <div className="pointer-events-none absolute bottom-3 left-4">
              <span className="rounded-full border border-[#4ADE80]/40 bg-[#07130C]/85 px-2.5 py-0.5 text-[10px] font-bold text-[#4ADE80] uppercase">
                Foto personalizada activa
              </span>
            </div>
          </div>
        ) : (
          <div className="flex h-36 flex-col items-center justify-center gap-2 bg-[radial-gradient(ellipse_65%_70%_at_70%_35%,rgba(0,168,79,0.18),rgba(4,11,7,0.96))] px-4 text-center">
            <ImageIcon
              className="h-6 w-6 text-[#4ADE80]/75"
              aria-hidden="true"
            />
            <p className="text-xs font-semibold text-white">
              Fondo atmosférico verde esmeralda por defecto activo
            </p>
            <p className="text-[11px] text-[#A3B8AC]">
              Sube una fotografía del club o estadio para lucirla detrás del
              título principal.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
