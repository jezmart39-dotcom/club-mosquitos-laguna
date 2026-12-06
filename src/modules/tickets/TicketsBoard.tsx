"use client";

import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { toJpeg, toPng } from "html-to-image";
import { ChevronLeft, ChevronRight, Download, Ticket } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { ClubCrest } from "@/components/ui/ClubCrest";
import { cn } from "@/lib/utils";
import { useAccount } from "@/modules/account/AccountProvider";
import type { Match } from "@/types/database";

interface TicketsBoardProps {
  upcomingMatches: Match[];
}

function formatCardDateTime(iso: string): string {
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

function formatTicketParts(iso: string): { date: string; time: string } {
  try {
    const d = new Date(iso);
    const date = new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
      timeZone: "America/Mexico_City",
    })
      .format(d)
      .replace(".", "")
      .toUpperCase();
    const time = `${new Intl.DateTimeFormat("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "America/Mexico_City",
    }).format(d)} HRS`;
    return { date, time };
  } catch {
    return { date: "12 DIC 26", time: "20:00 HRS" };
  }
}

export function TicketsBoard({ upcomingMatches }: TicketsBoardProps) {
  const { user, subscription, openAccountModal } = useAccount();
  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    upcomingMatches[0]?.id ?? "",
  );
  const [downloadingFormat, setDownloadingFormat] = useState<
    "png" | "jpg" | null
  >(null);
  const [ticketFeedback, setTicketFeedback] = useState<string | null>(null);

  const carouselRef = useRef<HTMLDivElement>(null);
  const ticketRef = useRef<HTMLDivElement>(null);

  const selectedMatch =
    upcomingMatches.find((m) => m.id === selectedMatchId) ??
    upcomingMatches[0] ??
    null;

  const hasActiveSubscription = Boolean(
    subscription && subscription.status === "active",
  );

  const folioNumber = selectedMatch
    ? `#CML-2026-${String(selectedMatch.matchday ?? 15).padStart(2, "0")}84`
    : "#CML-2026-884";

  const scrollCarousel = (direction: "left" | "right") => {
    if (!carouselRef.current) return;
    const distance = direction === "left" ? -320 : 320;
    carouselRef.current.scrollBy({ left: distance, behavior: "smooth" });
  };

  const handleActionClick = (match: Match) => {
    setSelectedMatchId(match.id);
    if (!user) {
      openAccountModal(
        `Inicia sesión para ${hasActiveSubscription ? "reclamar" : "comprar"} tu boleto vs ${match.opponent}.`,
      );
      return;
    }

    setTicketFeedback(
      hasActiveSubscription
        ? `Boleto gratuito de abonado previsualizado para vs ${match.opponent}.`
        : `Boleto seleccionado para vs ${match.opponent} ($${match.ticket_price_mxn} MXN). Checkout Stripe listo en Fase 4.`,
    );
  };

  const handleDownload = async (format: "png" | "jpg") => {
    if (!ticketRef.current || !selectedMatch) return;
    setDownloadingFormat(format);
    setTicketFeedback(null);

    try {
      const options = {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: "#040B07",
      };
      const dataUrl =
        format === "png"
          ? await toPng(ticketRef.current, options)
          : await toJpeg(ticketRef.current, { ...options, quality: 0.95 });

      const link = document.createElement("a");
      const slug = selectedMatch.opponent
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-");
      link.download = `boleto-mosquitos-vs-${slug}.${format}`;
      link.href = dataUrl;
      link.click();
    } catch {
      setTicketFeedback(
        "No se pudo generar la descarga del boleto en este navegador.",
      );
    } finally {
      setDownloadingFormat(null);
    }
  };

  const ticketDateParts = selectedMatch
    ? formatTicketParts(selectedMatch.kickoff_at)
    : { date: "12 DIC 26", time: "20:00 HRS" };

  return (
    <section
      id="boletos"
      className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="mb-8 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-white uppercase sm:text-3xl">
            BOLETOS
          </h2>
          <p className="mt-1.5 text-sm text-[#A3B8AC]">
            Adquiere tus entradas para los próximos encuentros en casa.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollCarousel("left")}
            aria-label="Desplazar boletos a la izquierda"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1E5631]/60 bg-[#0C1D14] text-white transition hover:border-[#4ADE80]/60"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollCarousel("right")}
            aria-label="Desplazar boletos a la derecha"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#1E5631]/60 bg-[#0C1D14] text-white transition hover:border-[#4ADE80]/60"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </motion.div>

      {/* Horizontal smooth carousel */}
      <div
        ref={carouselRef}
        className="custom-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4"
      >
        {upcomingMatches.map((match) => {
          const isSelected = match.id === selectedMatch?.id;
          return (
            <motion.article
              key={match.id}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              onClick={() => setSelectedMatchId(match.id)}
              className={cn(
                "glass-card flex min-w-[270px] flex-1 cursor-pointer snap-start flex-col justify-between rounded-2xl p-5 transition-colors sm:min-w-[285px]",
                isSelected
                  ? "border-[#4ADE80]/70 bg-[#0F261A]/90 shadow-[0_0_28px_rgba(0,168,79,0.2)]"
                  : "border-[#1E5631]/45 hover:border-[#4ADE80]/45",
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
                    {match.matchday_label ?? `JORNADA ${match.matchday ?? "-"}`}
                  </span>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border border-[#1E5631]/60 bg-[#07130C] text-[10px] font-bold text-[#A3B8AC]">
                    {match.opponent.slice(0, 2).toUpperCase()}
                  </span>
                </div>

                <h3 className="mt-2.5 text-lg font-extrabold text-white">
                  vs {match.opponent}
                </h3>
                <p className="mt-1 text-xs text-[#A3B8AC]">
                  {formatCardDateTime(match.kickoff_at)}
                </p>

                <p className="mt-3 text-xs font-extrabold text-[#4ADE80]">
                  {hasActiveSubscription
                    ? "Gratis — Abonado"
                    : `$${match.ticket_price_mxn} MXN (Gratis para Abonados)`}
                </p>
              </div>

              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleActionClick(match);
                }}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#00A84F] px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.3)] transition hover:bg-[#16A34A]"
              >
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {hasActiveSubscription
                    ? "Reclamar Boleto"
                    : "Comprar Boleto"}
                </span>
              </button>
            </motion.article>
          );
        })}
      </div>

      {ticketFeedback && (
        <p
          role="status"
          aria-live="polite"
          className="mt-3 rounded-xl border border-[#4ADE80]/35 bg-[#00A84F]/15 px-4 py-2.5 text-xs font-medium text-[#4ADE80]"
        >
          {ticketFeedback}
        </p>
      )}

      {/* Official Digital Ticket Preview + PNG / JPG download */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, delay: 0.08, ease: "easeOut" }}
        className="glass-card mt-8 grid grid-cols-1 items-center gap-7 rounded-2xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)] lg:grid-cols-[4fr_6fr] lg:p-8"
      >
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
            VISTA PREVIA • FORMATO PNG / JPG
          </span>
          <h3 className="mt-2 text-2xl font-extrabold text-white">
            Tu Boleto Digital Oficial
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#A3B8AC]">
            Presenta el código QR directamente desde tu teléfono en los accesos
            del Estadio Territorio Santos Mosquitos o descárgalo en alta
            resolución.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={downloadingFormat !== null || !selectedMatch}
              onClick={() => handleDownload("png")}
              className="inline-flex items-center gap-2 rounded-full bg-[#00A84F] px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.4)] transition hover:bg-[#16A34A] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {downloadingFormat === "png"
                  ? "Generando PNG..."
                  : "Descargar PNG"}
              </span>
            </button>

            <button
              type="button"
              disabled={downloadingFormat !== null || !selectedMatch}
              onClick={() => handleDownload("jpg")}
              className="inline-flex items-center gap-2 rounded-full border border-[#1E5631]/75 bg-[#07130C] px-5 py-2.5 text-xs font-bold text-white transition hover:border-[#4ADE80]/60 hover:bg-[#0F2218] disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
              <span>
                {downloadingFormat === "jpg"
                  ? "Generando JPG..."
                  : "Descargar JPG"}
              </span>
            </button>
          </div>
        </div>

        {/* Downloadable Santos-inspired Ticket Card */}
        <div className="flex justify-center lg:justify-end">
          <div
            ref={ticketRef}
            className="relative flex w-full max-w-[540px] flex-col overflow-hidden rounded-2xl border border-[#1E5631]/70 bg-[#07130C] shadow-[0_18px_50px_rgba(0,0,0,0.6)] sm:flex-row"
          >
            {/* Santos-style green & white hoops accent strip on left */}
            <div
              aria-hidden="true"
              className="flex h-3 w-full flex-row sm:h-auto sm:w-3.5 sm:flex-col"
            >
              <span className="flex-1 bg-[#00A84F]" />
              <span className="flex-1 bg-white" />
              <span className="flex-1 bg-[#00A84F]" />
              <span className="flex-1 bg-white" />
              <span className="flex-1 bg-[#00A84F]" />
            </div>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <ClubCrest size="sm" />
                  <span className="text-[11px] font-extrabold tracking-[0.12em] text-white uppercase">
                    CLUB MOSQUITOS LAGUNA
                  </span>
                </div>
                <span className="rounded-full border border-[#4ADE80]/30 bg-[#00A84F]/15 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#4ADE80] uppercase">
                  {hasActiveSubscription ? "ABONADO VIP" : "ACCESO GENERAL"}
                </span>
              </div>

              <div className="my-4">
                <p className="text-[10px] font-semibold tracking-[0.12em] text-[#A3B8AC] uppercase">
                  {selectedMatch?.matchday_label ?? "JORNADA 15"} •{" "}
                  {selectedMatch?.stadium ?? "ESTADIO TERRITORIO SANTOS MOSQUITOS"}
                </p>
                <p className="mt-1 text-lg font-black tracking-tight text-white uppercase sm:text-xl">
                  MOSQUITOS VS{" "}
                  {selectedMatch?.opponent.toUpperCase() ?? "TROYANAS"}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-dashed border-[#1E5631]/65 pt-3 text-xs">
                <div>
                  <span className="block text-[9px] font-bold tracking-widest text-[#A3B8AC] uppercase">
                    FECHA
                  </span>
                  <span className="font-extrabold text-white">
                    {ticketDateParts.date}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] font-bold tracking-widest text-[#A3B8AC] uppercase">
                    HORA
                  </span>
                  <span className="font-extrabold text-white">
                    {ticketDateParts.time}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] font-bold tracking-widest text-[#A3B8AC] uppercase">
                    ZONA
                  </span>
                  <span className="font-extrabold text-[#4ADE80]">
                    ORIENTE B-14
                  </span>
                </div>
              </div>
            </div>

            {/* Perforated divider + Real QR */}
            <div className="flex flex-row items-center justify-between gap-3 border-t border-dashed border-[#1E5631]/70 bg-[#0A1811] p-4 sm:w-40 sm:flex-col sm:justify-center sm:border-t-0 sm:border-l">
              <div className="rounded-xl bg-white p-2 shadow-sm">
                <QRCodeSVG
                  value={`CLUB-MOSQUITOS-LAGUNA|${folioNumber}|${selectedMatch?.opponent ?? "TROYANAS"}|${ticketDateParts.date}`}
                  size={84}
                  level="M"
                  bgColor="#FFFFFF"
                  fgColor="#040B07"
                />
              </div>
              <div className="text-right sm:text-center">
                <span className="block text-[9px] font-bold tracking-widest text-[#A3B8AC] uppercase">
                  FOLIO OFICIAL
                </span>
                <span className="text-[11px] font-extrabold text-white tabular-nums">
                  {folioNumber}
                </span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
