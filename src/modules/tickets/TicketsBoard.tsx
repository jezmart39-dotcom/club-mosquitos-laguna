"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Minus,
  Plus,
  Ticket as TicketIcon,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { useAccount } from "@/modules/account/AccountProvider";
import type { Match, Ticket } from "@/types/database";
import { OfficialDigitalTicket } from "./OfficialDigitalTicket";

interface TicketsBoardProps {
  upcomingMatches: Match[];
  initialHasActiveSubscription?: boolean;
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

export function TicketsBoard({
  upcomingMatches,
  initialHasActiveSubscription = false,
}: TicketsBoardProps) {
  const router = useRouter();
  const { user, profile, subscription } = useAccount();
  const [isMounted, setIsMounted] = useState(false);
  const [selectedMatchId, setSelectedMatchId] = useState<string>(
    upcomingMatches[0]?.id ?? "",
  );

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setIsMounted(true);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, []);
  const [claimedTicketsByMatch, setClaimedTicketsByMatch] = useState<
    Record<string, Ticket>
  >({});
  const [claimingMatchId, setClaimingMatchId] = useState<string | null>(null);
  const [claimModalTicket, setClaimModalTicket] = useState<{
    ticket: Ticket;
    match: Match;
    alreadyClaimed: boolean;
  } | null>(null);

  const [purchaseModalMatch, setPurchaseModalMatch] = useState<Match | null>(
    null,
  );
  const [buyerNameDraft, setBuyerNameDraft] = useState<string | null>(null);
  const [buyerEmailDraft, setBuyerEmailDraft] = useState<string | null>(null);
  const [quantity, setQuantity] = useState<number>(2);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [ticketFeedback, setTicketFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [purchaseError, setPurchaseError] = useState<string | null>(null);

  const carouselRef = useRef<HTMLDivElement>(null);
  const purchaseModalTitleId = useId();
  const claimModalTitleId = useId();
  const buyerNameId = useId();
  const buyerEmailId = useId();

  const selectedMatch =
    upcomingMatches.find((m) => m.id === selectedMatchId) ??
    upcomingMatches[0] ??
    null;

  const clientHasActiveSubscription = Boolean(
    subscription && subscription.status === "active",
  );
  const effectiveHasActiveSubscription = isMounted
    ? clientHasActiveSubscription
    : initialHasActiveSubscription;

  const selectedIndex = Math.max(
    0,
    upcomingMatches.findIndex((m) => m.id === selectedMatch?.id),
  );
  const activeClaimedTicket = selectedMatch
    ? claimedTicketsByMatch[selectedMatch.id]
    : undefined;
  const previewFolio =
    activeClaimedTicket?.ticket_code ??
    `#CML-2026-${String(selectedIndex + 15).padStart(2, "0")}84`;

  const buyerName =
    buyerNameDraft ?? profile?.username ?? user?.email?.split("@")[0] ?? "";
  const buyerEmail = buyerEmailDraft ?? profile?.email ?? user?.email ?? "";

  const scrollCarousel = (direction: "left" | "right") => {
    if (!carouselRef.current) return;
    const distance = direction === "left" ? -320 : 320;
    carouselRef.current.scrollBy({ left: distance, behavior: "smooth" });
  };

  const handleActionClick = async (match: Match) => {
    setSelectedMatchId(match.id);
    setTicketFeedback(null);

    if (effectiveHasActiveSubscription && user) {
      setClaimingMatchId(match.id);
      try {
        const response = await fetch("/api/tickets/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ matchId: match.id }),
        });
        const data = await response.json();

        if (!response.ok || !data.ticket) {
          setTicketFeedback({
            type: "error",
            text:
              data.error ??
              "No se pudo reclamar tu boleto gratuito de abonado.",
          });
          return;
        }

        const claimedTicket: Ticket = data.ticket;
        setClaimedTicketsByMatch((prev) => ({
          ...prev,
          [match.id]: claimedTicket,
        }));
        setClaimModalTicket({
          ticket: claimedTicket,
          match: data.match ?? match,
          alreadyClaimed: Boolean(data.alreadyClaimed),
        });
        setTicketFeedback({
          type: "success",
          text: data.alreadyClaimed
            ? `Ya habías reclamado tu boleto oficial (${claimedTicket.ticket_code}) vs ${match.opponent}. Puedes descargarlo abajo.`
            : `¡Boleto gratuito emitido (${claimedTicket.ticket_code}) para vs ${match.opponent}!`,
        });
        router.refresh();
      } catch {
        setTicketFeedback({
          type: "error",
          text: "Error de red al reclamar tu boleto de abonado.",
        });
      } finally {
        setClaimingMatchId(null);
      }
      return;
    }

    setPurchaseError(null);
    setQuantity(2);
    setPurchaseModalMatch(match);
  };

  const handlePaidCheckout = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!purchaseModalMatch) return;

    setPurchaseError(null);
    setCheckoutLoading(true);

    try {
      const response = await fetch("/api/stripe/checkout/ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          matchId: purchaseModalMatch.id,
          buyerName: buyerName.trim(),
          buyerEmail: buyerEmail.trim(),
          quantity,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.url) {
        setPurchaseError(
          data.error ?? "No se pudo iniciar la compra de boletos en Stripe.",
        );
        setCheckoutLoading(false);
        return;
      }

      window.location.assign(data.url);
    } catch {
      setPurchaseError("Error de conexión al procesar tu compra con Stripe.");
      setCheckoutLoading(false);
    }
  };

  return (
    <section
      id="boletos"
      className="scroll-mt-28 mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="mb-8 flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <span className="text-[11px] font-bold tracking-[0.16em] text-[#4ADE80] uppercase">
            TAQUILLA DIGITAL • $5 MXN / BOLETO
          </span>
          <h2 className="font-old-english mt-1 text-3xl leading-tight text-white drop-shadow-[0_0_20px_rgba(0,168,79,0.28)] sm:text-4xl md:text-5xl">
            Boletos del Partido
          </h2>
          <p className="mt-1 text-sm text-[#A3B8AC]">
            {effectiveHasActiveSubscription
              ? "Como abonado activo tienes 1 boleto gratuito por partido con descarga inmediata."
              : "Selecciona el partido, completa tus datos y descarga tu boleto digital oficial con QR."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Desplazar partidos hacia la izquierda"
            onClick={() => scrollCarousel("left")}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1E5631]/65 bg-[#0C1D14] text-white transition hover:border-[#4ADE80]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Desplazar partidos hacia la derecha"
            onClick={() => scrollCarousel("right")}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1E5631]/65 bg-[#0C1D14] text-white transition hover:border-[#4ADE80]"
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
          const isClaimingThis = claimingMatchId === match.id;
          return (
            <motion.article
              key={match.id}
              whileHover={{ y: -3 }}
              onClick={() => setSelectedMatchId(match.id)}
              className={cn(
                "glass-card flex min-w-[260px] flex-1 cursor-pointer snap-start flex-col justify-between rounded-2xl p-5 transition sm:min-w-[290px]",
                isSelected
                  ? "border-[#4ADE80]/70 bg-[#0F2418]/90 shadow-[0_14px_36px_rgba(0,168,79,0.2)]"
                  : "border-[#1E5631]/40 hover:border-[#4ADE80]/40",
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full border border-[#1E5631]/65 bg-[#07130C] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#4ADE80] uppercase">
                    {effectiveHasActiveSubscription ? "GRATIS ABONADO" : "$5 MXN"}
                  </span>
                  <span className="text-[11px] font-medium text-[#A3B8AC]">
                    LOCAL
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-extrabold text-white">
                  Mosquitos vs {match.opponent}
                </h3>
                <p className="mt-1 text-xs text-[#A3B8AC]">
                  {formatCardDateTime(match.match_date)}
                </p>
              </div>

              <button
                type="button"
                disabled={isClaimingThis}
                onClick={(event) => {
                  event.stopPropagation();
                  void handleActionClick(match);
                }}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#00A84F] px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.3)] transition hover:bg-[#16A34A] disabled:opacity-60"
              >
                {isClaimingThis ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <TicketIcon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>
                  {isClaimingThis
                    ? "Emitiendo boleto..."
                    : effectiveHasActiveSubscription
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
          className={cn(
            "mt-3 rounded-xl border px-4 py-2.5 text-xs font-medium",
            ticketFeedback.type === "error"
              ? "border-red-400/40 bg-red-500/15 text-red-200"
              : "border-[#4ADE80]/35 bg-[#00A84F]/15 text-[#4ADE80]",
          )}
        >
          {ticketFeedback.text}
        </p>
      )}

      {/* Official Digital Ticket Interactive Preview (downloads unlock only after purchase or claim) */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, delay: 0.08, ease: "easeOut" }}
        className="glass-card mt-8 grid grid-cols-1 items-center gap-7 rounded-2xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.45)] lg:grid-cols-[4fr_6fr] lg:p-8"
      >
        <div>
          <span className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
            VISTA PREVIA INTERACTIVA
          </span>
          <h3 className="mt-2 text-2xl font-extrabold text-white">
            Tu Boleto Digital Oficial
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#A3B8AC]">
            Tu boleto digital con código QR único y folio oficial se desbloquea
            y queda listo para descargar en PNG o JPG automáticamente al
            completar tu compra o reclamo como abonado.
          </p>
        </div>

        <div className="flex w-full flex-col items-center lg:items-end">
          {selectedMatch && (
            <OfficialDigitalTicket
              opponent={selectedMatch.opponent}
              matchDate={selectedMatch.match_date}
              ticketCode={previewFolio}
              isSubscriberTicket={
                activeClaimedTicket
                  ? activeClaimedTicket.ticket_type === "subscriber_free"
                  : effectiveHasActiveSubscription
              }
              buyerName={activeClaimedTicket?.buyer_name ?? null}
              showDownloadButtons={false}
            />
          )}
        </div>
      </motion.div>

      {/* Paid Ticket Stripe Checkout Modal */}
      <Modal
        open={Boolean(purchaseModalMatch)}
        onClose={() => {
          if (!checkoutLoading) {
            setPurchaseModalMatch(null);
            setPurchaseError(null);
          }
        }}
        titleId={purchaseModalTitleId}
        maxWidthClass="max-w-md"
      >
        {purchaseModalMatch && (
          <form onSubmit={handlePaidCheckout}>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
              Taquilla Oficial • Pago Seguro Stripe
            </p>
            <h3
              id={purchaseModalTitleId}
              className="mt-1.5 text-xl font-extrabold text-white"
            >
              Mosquitos vs {purchaseModalMatch.opponent}
            </h3>
            <p className="mt-1 text-xs text-[#A3B8AC]">
              {formatCardDateTime(purchaseModalMatch.match_date)}
            </p>

            <div className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor={buyerNameId}
                  className="block text-[11px] font-bold tracking-[0.12em] text-[#A3B8AC] uppercase"
                >
                  Nombre del comprador
                </label>
                <input
                  id={buyerNameId}
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={buyerName}
                  onChange={(e) => setBuyerNameDraft(e.target.value)}
                  placeholder="Ej. Carlos Mendoza"
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-4 py-2.5 text-sm text-white placeholder:text-[#A3B8AC]/50 focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={buyerEmailId}
                  className="block text-[11px] font-bold tracking-[0.12em] text-[#A3B8AC] uppercase"
                >
                  Correo electrónico
                </label>
                <input
                  id={buyerEmailId}
                  type="email"
                  required
                  value={buyerEmail}
                  onChange={(e) => setBuyerEmailDraft(e.target.value)}
                  placeholder="correo@ejemplo.com"
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-4 py-2.5 text-sm text-white placeholder:text-[#A3B8AC]/50 focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div className="rounded-2xl border border-[#1E5631]/50 bg-[#07130C]/85 p-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-xs font-bold text-white">
                      Cantidad de boletos
                    </span>
                    <span className="text-[11px] text-[#A3B8AC]">
                      $5 MXN c/u • Mínimo 2 boletos
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Disminuir cantidad"
                      disabled={quantity <= 2 || checkoutLoading}
                      onClick={() => setQuantity((q) => Math.max(2, q - 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#1E5631]/70 bg-[#0C1D14] text-white transition hover:border-[#4ADE80] disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="w-7 text-center text-sm font-black text-white tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Aumentar cantidad"
                      disabled={quantity >= 20 || checkoutLoading}
                      onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#1E5631]/70 bg-[#0C1D14] text-white transition hover:border-[#4ADE80] disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <p className="mt-2.5 text-[11px] leading-relaxed text-[#A3B8AC]">
                  Stripe México solicita un mínimo bancario de $10 MXN por pago
                  con tarjeta (equivalente a 2 boletos).
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-[#1E5631]/40 pt-2.5">
                  <span className="text-xs font-semibold text-[#A3B8AC]">
                    Total a pagar
                  </span>
                  <span className="text-lg font-black text-[#4ADE80] tabular-nums">
                    ${quantity * 5} MXN
                  </span>
                </div>
              </div>
            </div>

            {purchaseError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs font-medium text-red-200"
              >
                {purchaseError}
              </p>
            )}

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                disabled={checkoutLoading}
                onClick={() => {
                  setPurchaseModalMatch(null);
                  setPurchaseError(null);
                }}
                className="rounded-full border border-[#1E5631]/65 bg-[#07130C] px-4 py-2.5 text-xs font-semibold text-[#A3B8AC] hover:text-white disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={checkoutLoading}
                className="inline-flex items-center gap-2 rounded-full bg-[#00A84F] px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.4)] hover:bg-[#16A34A] disabled:opacity-60"
              >
                {checkoutLoading && (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {checkoutLoading
                    ? "Redirigiendo a Stripe..."
                    : `Pagar $${quantity * 5} MXN`}
                </span>
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Subscriber Free Claim Digital Ticket Modal */}
      <Modal
        open={Boolean(claimModalTicket)}
        onClose={() => setClaimModalTicket(null)}
        titleId={claimModalTitleId}
        maxWidthClass="max-w-xl"
      >
        {claimModalTicket && (
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
              {claimModalTicket.alreadyClaimed
                ? "Boleto Recuperado • Abonado Activo"
                : "Boleto Emitido • Abonado Activo"}
            </p>
            <h3
              id={claimModalTitleId}
              className="mt-1.5 text-2xl font-extrabold text-white"
            >
              ¡Tu Acceso Oficial está Listo!
            </h3>
            <p className="mt-1 mb-5 text-xs text-[#A3B8AC]">
              Descarga tu boleto en formato PNG o JPG para presentarlo en el
              estadio.
            </p>

            <OfficialDigitalTicket
              opponent={claimModalTicket.match.opponent}
              matchDate={claimModalTicket.match.match_date}
              ticketCode={claimModalTicket.ticket.ticket_code}
              isSubscriberTicket
              buyerName={claimModalTicket.ticket.buyer_name}
              showDownloadButtons
            />
          </div>
        )}
      </Modal>
    </section>
  );
}
