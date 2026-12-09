"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Ticket,
} from "lucide-react";
import { siAmericanexpress, siVisa } from "simple-icons";
import { Modal } from "@/components/ui/Modal";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { cn } from "@/lib/utils";
import { useAccount } from "@/modules/account/AccountProvider";
import type { BillingCycle, SubscriptionPlan } from "@/types/database";
import { PLAN_BENEFITS, getPlanConfig } from "./plans";

interface PlanConfig {
  plan: SubscriptionPlan;
  badge: string;
  title: string;
  featured?: boolean;
  hasIntervalToggle?: boolean;
  monthlyPrice?: string;
  semestralPrice: string;
  benefits: string[];
}

const PLANS: PlanConfig[] = [
  {
    plan: "gold",
    badge: "RECOMENDADO",
    title: "ABONO GOLD",
    featured: true,
    hasIntervalToggle: false,
    semestralPrice: "$699 MXN / Semestral",
    benefits: PLAN_BENEFITS.gold,
  },
  {
    plan: "silver",
    badge: "MEMBRESÍA CLUB",
    title: "ABONO SILVER",
    hasIntervalToggle: true,
    monthlyPrice: "$15 MXN / Mensual",
    semestralPrice: "$80 MXN / Semestral",
    benefits: PLAN_BENEFITS.silver,
  },
  {
    plan: "estandar",
    badge: "ESENCIAL",
    title: "ABONO ESTÁNDAR",
    hasIntervalToggle: true,
    monthlyPrice: "$9 MXN / Mensual",
    semestralPrice: "$45 MXN / Semestral",
    benefits: PLAN_BENEFITS.estandar,
  },
];

export function SubscriptionsBoard() {
  const { user, openAccountModal } = useAccount();
  const [cycles, setCycles] = useState<
    Record<"silver" | "estandar", BillingCycle>
  >({
    silver: "monthly",
    estandar: "monthly",
  });
  const [selectedPlan, setSelectedPlan] = useState<{
    planConfig: PlanConfig;
    cycle: BillingCycle;
    priceLabel: string;
  } | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const confirmModalTitleId = useId();

  const handleSelectPlan = (planConfig: PlanConfig) => {
    const cycle: BillingCycle =
      planConfig.plan === "gold"
        ? "semestral"
        : cycles[planConfig.plan as "silver" | "estandar"];

    const priceLabel =
      cycle === "monthly" && planConfig.monthlyPrice
        ? planConfig.monthlyPrice
        : planConfig.semestralPrice;

    if (!user) {
      openAccountModal(
        `Inicia sesión o crea tu cuenta para adquirir ${planConfig.title} (${priceLabel}).`,
      );
      return;
    }

    setCheckoutError(null);
    setSelectedPlan({ planConfig, cycle, priceLabel });
  };

  const handleProceedToStripe = async () => {
    if (!selectedPlan) return;
    setCheckoutLoading(true);
    setCheckoutError(null);

    try {
      const response = await fetch("/api/stripe/checkout/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: selectedPlan.planConfig.plan,
          billingCycle: selectedPlan.cycle,
        }),
      });
      const data = await response.json();

      if (!response.ok || !data.url) {
        setCheckoutError(
          data.error ?? "No se pudo abrir la pasarela de pago Stripe.",
        );
        setCheckoutLoading(false);
        return;
      }

      window.location.assign(data.url);
    } catch {
      setCheckoutError(
        "Error de conexión al iniciar tu suscripción con Stripe.",
      );
      setCheckoutLoading(false);
    }
  };

  const selectedStripeMeta = selectedPlan
    ? getPlanConfig(selectedPlan.planConfig.plan, selectedPlan.cycle)
    : null;

  return (
    <section
      id="abonos"
      className="scroll-mt-28 mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="mb-10 text-center"
      >
        <h2 className="font-old-english text-3xl leading-tight text-white drop-shadow-[0_0_20px_rgba(0,168,79,0.28)] sm:text-4xl md:text-5xl">
          Abonos Oficiales
        </h2>
        <p className="mt-2 text-sm text-[#A3B8AC]">
          Asegura tu lugar todo el torneo y disfruta beneficios exclusivos del
          club.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {PLANS.map((planConfig, index) => {
          const cycle: BillingCycle =
            planConfig.plan === "gold"
              ? "semestral"
              : cycles[planConfig.plan as "silver" | "estandar"];

          const activePrice =
            cycle === "monthly" && planConfig.monthlyPrice
              ? planConfig.monthlyPrice
              : planConfig.semestralPrice;

          return (
            <motion.article
              key={planConfig.plan}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.45,
                delay: index * 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={cn(
                "glass-card relative flex flex-col justify-between rounded-2xl transition-transform duration-200 hover:-translate-y-1",
                planConfig.featured
                  ? "border-amber-400/55 shadow-[0_20px_60px_rgba(0,0,0,0.55),0_0_40px_rgba(234,179,8,0.12)]"
                  : "border-[#1E5631]/45 shadow-[0_20px_50px_rgba(0,0,0,0.45)]",
              )}
            >
              <SpotlightCard
                variant={planConfig.featured ? "gold" : "emerald"}
                className="flex h-full flex-col justify-between p-6 sm:p-7"
              >
                <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "text-[11px] font-bold tracking-[0.14em] uppercase",
                      planConfig.featured ? "text-amber-300" : "text-[#4ADE80]",
                    )}
                  >
                    {planConfig.badge}
                  </span>
                  {planConfig.featured ? (
                    <Award
                      className="h-5 w-5 text-amber-300"
                      aria-hidden="true"
                    />
                  ) : planConfig.plan === "silver" ? (
                    <ShieldCheck
                      className="h-5 w-5 text-[#A3B8AC]"
                      aria-hidden="true"
                    />
                  ) : (
                    <Ticket
                      className="h-5 w-5 text-[#A3B8AC]"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <h3 className="mt-2.5 text-xl font-black tracking-tight text-white">
                  {planConfig.title}
                </h3>

                {planConfig.hasIntervalToggle && (
                  <div className="mt-4 inline-flex rounded-full border border-[#1E5631]/60 bg-[#07130C] p-1">
                    {(["monthly", "semestral"] as const).map((option) => {
                      const active = cycle === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() =>
                            setCycles((prev) => ({
                              ...prev,
                              [planConfig.plan]: option,
                            }))
                          }
                          className={cn(
                            "relative rounded-full px-3 py-1 text-[11px] font-bold transition-colors",
                            active
                              ? "text-white"
                              : "text-[#A3B8AC] hover:text-white",
                          )}
                        >
                          {active && (
                            <motion.span
                              layoutId={`sub-interval-${planConfig.plan}`}
                              transition={{
                                type: "spring",
                                stiffness: 400,
                                damping: 32,
                              }}
                              className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-[#00A84F]"
                            />
                          )}
                          {option === "monthly" ? "Mensual" : "Semestral"}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="mt-3 min-h-[2rem]">
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={activePrice}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.18 }}
                      className={cn(
                        "text-sm font-extrabold",
                        planConfig.featured
                          ? "text-amber-300"
                          : "text-[#4ADE80]",
                      )}
                    >
                      {activePrice}
                    </motion.p>
                  </AnimatePresence>
                </div>

                <ul className="mt-5 space-y-2.5 border-t border-[#1E5631]/35 pt-5">
                  {planConfig.benefits.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-[#A3B8AC]"
                    >
                      <CheckCircle2
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          planConfig.featured
                            ? "text-amber-300"
                            : "text-[#4ADE80]",
                        )}
                        aria-hidden="true"
                      />
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleSelectPlan(planConfig)}
                className={cn(
                  "relative z-10 mt-7 w-full rounded-full py-3 text-xs font-bold tracking-wide uppercase transition",
                  planConfig.featured
                    ? "bg-[#00A84F] text-white shadow-[0_0_24px_rgba(0,168,79,0.45)] hover:bg-[#16A34A]"
                    : "border border-[#1E5631]/75 bg-[#0C1D14] text-white hover:border-[#4ADE80]/60 hover:bg-[#0F2218]",
                )}
              >
                Adquirir Abono
              </button>
              </SpotlightCard>
            </motion.article>
          );
        })}
      </div>

      {/* Visa & Mastercard Official Acceptance Strip */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.45 }}
        className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-[#A3B8AC]"
      >
        <span className="font-semibold tracking-wider uppercase">
          Pagos seguros procesados con tarjeta:
        </span>
        {/* Official VISA wordmark vector from simple-icons */}
        <svg
          viewBox="0 0 24 24"
          className="h-7 w-auto overflow-visible"
          role="img"
          aria-label="VISA"
        >
          <path d={siVisa.path} fill="#FFFFFF" />
        </svg>

        {/* Mastercard SVG badge */}
        <svg
          viewBox="0 0 132 32"
          className="h-7 w-auto"
          role="img"
          aria-label="Mastercard"
        >
          <circle cx="18" cy="16" r="11" fill="#EB001B" />
          <circle cx="32" cy="16" r="11" fill="#F79E1B" />
          <path
            d="M25 7.36C27.43 9.37 29 12.49 29 16C29 19.51 27.43 22.63 25 24.64C22.57 22.63 21 19.51 21 16C21 12.49 22.57 9.37 25 7.36Z"
            fill="#FF5F00"
          />
          <text
            x="50"
            y="20.5"
            fill="#FFFFFF"
            fontSize="13.5"
            fontWeight="700"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="-0.2"
          >
            mastercard
          </text>
        </svg>

        {/* Official American Express (AMEX) vector from simple-icons */}
        <svg
          viewBox="0 0 24 24"
          className="h-7 w-7 overflow-visible rounded-sm"
          role="img"
          aria-label="American Express"
        >
          <rect width="24" height="24" rx="2" fill="#FFFFFF" />
          <path d={siAmericanexpress.path} fill="#006FCF" />
        </svg>
      </motion.div>

      {/* Stripe Checkout Confirmation Modal */}
      <Modal
        open={Boolean(selectedPlan)}
        onClose={() => {
          if (!checkoutLoading) {
            setSelectedPlan(null);
            setCheckoutError(null);
          }
        }}
        titleId={confirmModalTitleId}
        maxWidthClass="max-w-md"
      >
        {selectedPlan && (
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
              Confirmación de Suscripción
            </p>
            <h3
              id={confirmModalTitleId}
              className="mt-1.5 text-2xl font-extrabold text-white"
            >
              {selectedPlan.planConfig.title}
            </h3>
            <p className="mt-1 text-sm font-bold text-amber-300">
              {selectedStripeMeta?.priceLabel ?? selectedPlan.priceLabel}
            </p>
            {selectedStripeMeta?.stripeMinimumNote && (
              <p className="mt-1 text-[11px] text-[#A3B8AC]">
                {selectedStripeMeta.stripeMinimumNote}
              </p>
            )}

            <ul className="mt-4 space-y-2 rounded-2xl border border-[#1E5631]/45 bg-[#07130C]/85 p-4">
              {selectedPlan.planConfig.benefits.map((benefit) => (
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

            <p className="mt-4 text-xs leading-relaxed text-[#A3B8AC]">
              Tu cuenta (<span className="text-white">{user?.email}</span>) se
              vinculará directamente con Stripe Checkout para activar tu membresía
              de inmediato.
            </p>

            {checkoutError && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2 text-xs font-medium text-red-200"
              >
                {checkoutError}
              </p>
            )}

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                disabled={checkoutLoading}
                onClick={() => {
                  setSelectedPlan(null);
                  setCheckoutError(null);
                }}
                className="rounded-full border border-[#1E5631]/65 bg-[#07130C] px-4 py-2.5 text-xs font-semibold text-[#A3B8AC] hover:text-white disabled:opacity-50"
              >
                Cerrar
              </button>
              <button
                type="button"
                disabled={checkoutLoading}
                onClick={handleProceedToStripe}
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
                    : "Pagar con Stripe"}
                </span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
