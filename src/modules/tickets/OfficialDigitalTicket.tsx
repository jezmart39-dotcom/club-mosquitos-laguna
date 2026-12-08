"use client";

import { useRef, useState } from "react";
import { toJpeg, toPng } from "html-to-image";
import { Download } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { ClubCrest } from "@/components/ui/ClubCrest";

export function formatTicketParts(iso: string): { date: string; time: string } {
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

interface OfficialDigitalTicketProps {
  opponent: string;
  matchDate: string;
  ticketCode: string;
  isSubscriberTicket: boolean;
  buyerName?: string | null;
  showDownloadButtons?: boolean;
  onDownloadError?: (message: string) => void;
}

export function OfficialDigitalTicket({
  opponent,
  matchDate,
  ticketCode,
  isSubscriberTicket,
  buyerName,
  showDownloadButtons = false,
  onDownloadError,
}: OfficialDigitalTicketProps) {
  const ticketRef = useRef<HTMLDivElement>(null);
  const [downloadingFormat, setDownloadingFormat] = useState<
    "png" | "jpg" | null
  >(null);

  const ticketDateParts = formatTicketParts(matchDate);
  const cleanCode = ticketCode.startsWith("#") ? ticketCode : `#${ticketCode}`;
  const qrCodeValue = `CLUB-MOSQUITOS-LAGUNA|${cleanCode}|${opponent}|${ticketDateParts.date}|${buyerName || "ACCESO"}`;

  const handleDownload = async (format: "png" | "jpg") => {
    if (!ticketRef.current) return;
    setDownloadingFormat(format);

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
      const slug = opponent.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const codeSlug = ticketCode
        .replace(/^#/, "")
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, "");
      link.download = `boleto-mosquitos-vs-${slug}-${codeSlug}.${format}`;
      link.href = dataUrl;
      link.click();
    } catch {
      onDownloadError?.(
        "No se pudo generar la descarga del boleto en este navegador.",
      );
    } finally {
      setDownloadingFormat(null);
    }
  };

  return (
    <div className="w-full">
      <div
        ref={ticketRef}
        className="relative flex w-full max-w-[540px] flex-col overflow-hidden rounded-2xl border border-[#1E5631]/70 bg-[#07130C] shadow-[0_18px_50px_rgba(0,0,0,0.6)] sm:flex-row"
      >
        {/* Santos-style green & white hoops accent strip */}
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
              {isSubscriberTicket ? "ABONADO VIP" : "ACCESO GENERAL"}
            </span>
          </div>

          <div className="my-4">
            <p className="text-[10px] font-semibold tracking-[0.12em] text-[#A3B8AC] uppercase">
              ESTADIO TERRITORIO SANTOS MOSQUITOS
            </p>
            <p className="mt-1 text-lg font-black tracking-tight text-white uppercase sm:text-xl">
              MOSQUITOS VS {opponent.toUpperCase()}
            </p>
            {buyerName && (
              <p className="mt-1 text-xs font-semibold text-[#4ADE80]">
                Titular: {buyerName}
              </p>
            )}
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
              value={qrCodeValue}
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
              {cleanCode}
            </span>
          </div>
        </div>
      </div>

      {showDownloadButtons && (
        <div className="mt-3 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={downloadingFormat !== null}
            onClick={() => handleDownload("png")}
            className="inline-flex items-center gap-2 rounded-full bg-[#00A84F] px-4 py-2 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.4)] transition hover:bg-[#16A34A] disabled:opacity-60"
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
            disabled={downloadingFormat !== null}
            onClick={() => handleDownload("jpg")}
            className="inline-flex items-center gap-2 rounded-full border border-[#1E5631]/75 bg-[#07130C] px-4 py-2 text-xs font-bold text-white transition hover:border-[#4ADE80]/60 hover:bg-[#0F2218] disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
            <span>
              {downloadingFormat === "jpg"
                ? "Generando JPG..."
                : "Descargar JPG"}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
