"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { toJpeg, toPng } from "html-to-image";
import { Download } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";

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
  const isCoarsePointerRef = useRef(false);
  const [downloadingFormat, setDownloadingFormat] = useState<
    "png" | "jpg" | null
  >(null);

  useEffect(() => {
    isCoarsePointerRef.current = window.matchMedia("(pointer: coarse)").matches;
  }, []);

  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);
  const rawSheenOpacity = useMotionValue(0);

  const springX = useSpring(rawX, { stiffness: 220, damping: 24 });
  const springY = useSpring(rawY, { stiffness: 220, damping: 24 });
  const sheenOpacity = useSpring(rawSheenOpacity, {
    stiffness: 240,
    damping: 28,
  });

  const rotateY = useTransform(springX, [0, 1], [-8, 8]);
  const rotateX = useTransform(springY, [0, 1], [8, -8]);
  const sheenX = useTransform(springX, [0, 1], [0, 100]);
  const sheenY = useTransform(springY, [0, 1], [0, 100]);

  const holographicBackground = useMotionTemplate`radial-gradient(420px circle at ${sheenX}% ${sheenY}%, rgba(255, 255, 255, 0.17), rgba(74, 222, 128, 0.14) 32%, rgba(0, 168, 79, 0.08) 58%, transparent 78%), linear-gradient(115deg, transparent 20%, rgba(74, 222, 128, 0.12) 40%, rgba(255, 255, 255, 0.15) 50%, rgba(167, 243, 208, 0.1) 60%, transparent 80%)`;

  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    if (isCoarsePointerRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const xRatio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    const yRatio = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
    rawX.set(xRatio);
    rawY.set(yRatio);
    rawSheenOpacity.set(1);
  };

  const handleMouseLeave = () => {
    rawX.set(0.5);
    rawY.set(0.5);
    rawSheenOpacity.set(0);
  };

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
        filter: (node: HTMLElement) =>
          !(node instanceof HTMLElement && node.dataset?.exportIgnore === "true"),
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
        style={{ perspective: "1100px" }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="w-full max-w-[540px]"
      >
        <motion.div
          style={{
            rotateX,
            rotateY,
            transformStyle: "preserve-3d",
          }}
          className="relative rounded-2xl"
        >
          {/* Flat ticket node captured by html-to-image (0deg tilt, no holographic overlay inside) */}
          <div
            ref={ticketRef}
            className="relative flex w-full flex-col overflow-hidden rounded-2xl border border-[#1E5631]/70 bg-[#07130C] shadow-[0_18px_50px_rgba(0,0,0,0.6)] sm:flex-row"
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
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/escudo-mosquitos.png"
                    alt="Club Mosquitos Laguna"
                    loading="eager"
                    decoding="sync"
                    className="h-7 w-7 shrink-0 object-contain"
                  />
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

          {/* Interactive VIP holographic sheen outside export node */}
          <motion.div
            aria-hidden="true"
            data-export-ignore="true"
            style={{
              opacity: sheenOpacity,
              background: holographicBackground,
            }}
            className="pointer-events-none absolute inset-0 rounded-2xl mix-blend-screen"
          />
        </motion.div>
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
