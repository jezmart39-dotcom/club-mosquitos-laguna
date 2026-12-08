"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PLAN_BENEFITS, PLAN_LABELS } from "@/modules/subscriptions/plans";
import { OfficialDigitalTicket } from "@/modules/tickets/OfficialDigitalTicket";
import type { Match, Subscription, Ticket } from "@/types/database";

type VerifyPayload =
  | {
      ok?: boolean;
      paid: true;
      type: "subscription";
      subscription: Subscription;
    }
  | {
      ok?: boolean;
      paid: true;
      type: "ticket";
      tickets: Ticket[];
      match: Match | null;
    };

type ModalStatus = "idle" | "loading" | "success" | "error";

const VERIFY_TIMEOUT_MS = 15_000;

export function CheckoutSuccessModal() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const routerRef = useRef(router);

  useEffect(() => {
    routerRef.current = router;
  }, [router]);

  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<ModalStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyPayload | null>(null);
  const verifiedSessionRef = useRef<string | null>(null);
  const lastSessionIdRef = useRef<string | null>(null);
  const titleId = useId();

  const checkoutParam = searchParams.get("checkout");
  const sessionIdParam = searchParams.get("session_id");

  const runVerification = useCallback(async (sessionId: string) => {
    setStatus("loading");
    setError(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      VERIFY_TIMEOUT_MS,
    );

    try {
      const response = await fetch("/api/stripe/verify-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
        signal: controller.signal,
      });

      const data = (await response.json().catch(() => null)) as
        | (VerifyPayload & { error?: string })
        | { ok?: boolean; paid?: boolean; error?: string }
        | null;

      if (!response.ok || !data || (!("ok" in data && data.ok) && !data.paid)) {
        setError(
          (data && "error" in data && data.error) ||
            "No pudimos confirmar tu pago en Stripe. Intenta nuevamente.",
        );
        setStatus("error");
        return;
      }

      const validSubscription =
        "type" in data &&
        data.type === "subscription" &&
        Boolean(data.subscription);
      const validTicket =
        "type" in data &&
        data.type === "ticket" &&
        Array.isArray(data.tickets);

      if (!validSubscription && !validTicket) {
        setError(
          "La respuesta de verificación no contiene los datos esperados de tu compra.",
        );
        setStatus("error");
        return;
      }

      setResult(data as VerifyPayload);
      setStatus("success");

      // Trigger background refreshes only AFTER modal reaches success and URL is clean.
      window.dispatchEvent(new Event("profile-updated"));
      routerRef.current.refresh();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError(
          "La verificación tardó más de 15 segundos. Presiona Reintentar para confirmar tu compra.",
        );
      } else {
        setError("Error de red al verificar tu pago con Stripe.");
      }
      setStatus("error");
    } finally {
      window.clearTimeout(timeoutId);
    }
  }, []);

  useEffect(() => {
    if (checkoutParam !== "success" || !sessionIdParam) return;
    if (verifiedSessionRef.current === sessionIdParam) return;

    verifiedSessionRef.current = sessionIdParam;
    lastSessionIdRef.current = sessionIdParam;

    // Clean URL immediately BEFORE any async fetch or background refresh.
    window.history.replaceState(null, "", window.location.pathname);

    setOpen(true);
    setResult(null);
    void runVerification(sessionIdParam);
  }, [checkoutParam, sessionIdParam, runVerification]);

  return (
    <Modal
      open={open}
      onClose={() => {
        if (status !== "loading") {
          setOpen(false);
        }
      }}
      titleId={titleId}
      maxWidthClass="max-w-xl"
    >
      {status === "loading" ? (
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
      ) : status === "error" ? (
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-amber-300 uppercase">
            Verificación de Pago
          </p>
          <h2 id={titleId} className="mt-1 text-xl font-extrabold text-white">
            Atención con tu transacción
          </h2>
          <p className="mt-3 rounded-xl border border-red-400/35 bg-red-500/15 px-4 py-3 text-xs text-red-200">
            {error ?? "No se pudo confirmar la transacción."}
          </p>
          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full border border-[#1E5631]/65 bg-[#07130C] px-4 py-2.5 text-xs font-semibold text-[#A3B8AC] hover:text-white"
            >
              Cerrar
            </button>
            <button
              type="button"
              onClick={() => {
                if (lastSessionIdRef.current) {
                  void runVerification(lastSessionIdRef.current);
                }
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#00A84F] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#16A34A]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reintentar</span>
            </button>
          </div>
        </div>
      ) : status === "success" && result?.type === "subscription" ? (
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
      ) : status === "success" && result?.type === "ticket" ? (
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
