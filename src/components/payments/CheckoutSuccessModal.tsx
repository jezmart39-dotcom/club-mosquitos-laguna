"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BadgeCheck, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useAccount } from "@/modules/account/AccountProvider";
import { PLAN_BENEFITS, PLAN_LABELS } from "@/modules/subscriptions/plans";
import { OfficialDigitalTicket } from "@/modules/tickets/OfficialDigitalTicket";
import type { Match, Subscription, Ticket } from "@/types/database";

type VerifyPayload =
  | { paid: true; type: "subscription"; subscription: Subscription }
  | { paid: true; type: "ticket"; tickets: Ticket[]; match: Match | null };

export function CheckoutSuccessModal() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { refreshAccount } = useAccount();

  const [open, setOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyPayload | null>(null);
  const verifiedSessionRef = useRef<string | null>(null);
  const titleId = useId();

  const checkoutParam = searchParams.get("checkout");
  const sessionIdParam = searchParams.get("session_id");

  useEffect(() => {
    if (checkoutParam !== "success" || !sessionIdParam) return;
    if (verifiedSessionRef.current === sessionIdParam) return;
    verifiedSessionRef.current = sessionIdParam;

    let active = true;
    setOpen(true);
    setVerifying(true);
    setError(null);

    async function verifyCheckout() {
      try {
        const response = await fetch("/api/stripe/verify-session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: sessionIdParam }),
        });
        const data = await response.json();

        if (!active) return;

        window.history.replaceState(null, "", window.location.pathname);

        if (!response.ok || !data.paid) {
          setError(
            data.error ??
              "No pudimos confirmar tu pago en Stripe. Intenta recargar en unos segundos.",
          );
          return;
        }

        setResult(data as VerifyPayload);
        await refreshAccount();
        router.refresh();
      } catch {
        if (!active) return;
        setError("Error de red al verificar tu pago con Stripe.");
      } finally {
        if (active) {
          setVerifying(false);
        }
      }
    }

    void verifyCheckout();

    return () => {
      active = false;
    };
  }, [checkoutParam, sessionIdParam, refreshAccount, router]);

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!verifying) {
          setOpen(false);
        }
      }}
      titleId={titleId}
      maxWidthClass="max-w-xl"
    >
      {verifying ? (
        <div className="flex flex-col items-center py-8 text-center">
          <Loader2
            className="h-9 w-9 animate-spin text-[#4ADE80]"
            aria-hidden="true"
          />
          <h2 id={titleId} className="mt-4 text-lg font-extrabold text-white">
            Confirmando tu pago seguro...
          </h2>
          <p className="mt-1 text-xs text-[#A3B8AC]">
            Validando tu transacción con Stripe y emitiendo tu acceso oficial.
          </p>
        </div>
      ) : error ? (
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-amber-300 uppercase">
            Verificación de Pago
          </p>
          <h2 id={titleId} className="mt-1 text-xl font-extrabold text-white">
            Atención con tu transacción
          </h2>
          <p className="mt-3 rounded-xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-xs text-red-200">
            {error}
          </p>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full bg-[#00A84F] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#16A34A]"
            >
              Entendido
            </button>
          </div>
        </div>
      ) : result?.type === "subscription" ? (
        <div>
          <div className="flex items-center gap-2 text-[#4ADE80]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase">
              ¡Pago Confirmado!
            </span>
          </div>

          <h2 id={titleId} className="mt-1.5 text-2xl font-extrabold text-white">
            ¡Bienvenido al Club de Abonados!
          </h2>
          <p className="mt-1 text-xs text-[#A3B8AC]">
            Tu membresía ya está activa en tu cuenta y lista para usar.
          </p>

          <div className="mt-4 rounded-2xl border border-[#4ADE80]/40 bg-[#07130C]/90 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BadgeCheck
                  className="h-5 w-5 text-[#4ADE80]"
                  aria-hidden="true"
                />
                <span className="text-base font-black text-white">
                  {PLAN_LABELS[result.subscription.plan]}
                </span>
              </div>
              <span className="rounded-full border border-[#4ADE80]/35 bg-[#00A84F]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#4ADE80] uppercase">
                {result.subscription.billing_cycle === "monthly"
                  ? "Mensual"
                  : "Semestral"}
              </span>
            </div>

            <ul className="mt-3 space-y-2 border-t border-[#1E5631]/40 pt-3">
              {PLAN_BENEFITS[result.subscription.plan].map((benefit) => (
                <li
                  key={benefit}
                  className="flex items-start gap-2 text-xs text-[#A3B8AC]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#4ADE80]"
                    aria-hidden="true"
                  />
                  <span>{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                const el = document.getElementById("boletos");
                if (el) {
                  window.scrollTo({
                    top: Math.max(
                      0,
                      el.getBoundingClientRect().top + window.scrollY - 96,
                    ),
                    behavior: "smooth",
                  });
                }
              }}
              className="rounded-full bg-[#00A84F] px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.4)] hover:bg-[#16A34A]"
            >
              Reclamar Boleto Gratis
            </button>
          </div>
        </div>
      ) : result?.type === "ticket" ? (
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
            Compra Confirmada • Stripe Checkout
          </p>
          <h2 id={titleId} className="mt-1.5 text-2xl font-extrabold text-white">
            {result.tickets.length > 1
              ? `¡Tus ${result.tickets.length} Boletos Oficiales están Listos!`
              : "¡Tu Boleto Oficial está Listo!"}
          </h2>
          <p className="mt-1 text-xs text-[#A3B8AC]">
            Descarga cada boleto en formato PNG o JPG para presentarlo en el
            Estadio Territorio Santos Mosquitos.
          </p>

          <div className="mt-4 space-y-5">
            {result.tickets.map((ticket) => (
              <OfficialDigitalTicket
                key={ticket.id}
                opponent={result.match?.opponent ?? "Mosquitos"}
                matchDate={
                  result.match?.match_date ?? new Date().toISOString()
                }
                ticketCode={ticket.ticket_code}
                isSubscriberTicket={false}
                buyerName={ticket.buyer_name}
                showDownloadButtons
              />
            ))}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}
