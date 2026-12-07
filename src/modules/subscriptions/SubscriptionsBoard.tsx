"use client";

import { useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Award, CheckCircle2, ShieldCheck, Ticket } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { useAccount } from "@/modules/account/AccountProvider";
import type { BillingInterval, SubscriptionTier } from "@/types/database";

interface PlanConfig {
  tier: SubscriptionTier;
  badge: string;
  title: string;
  featured?: boolean;
  hasIntervalToggle?: boolean;
  monthlyPrice?: string;
  semiannualPrice: string;
  benefits: string[];
}

const PLANS: PlanConfig[] = [
  {
    tier: "gold",
    badge: "RECOMENDADO",
    title: "ABONO GOLD",
    featured: true,
    hasIntervalToggle: false,
    semiannualPrice: "$699 MXN / Semestral",
    benefits: [
      "Playera del equipo autografiada por los jugadores de la plantilla",
      "Carta y postal de agradecimiento",
      "Boletos gratis de todo el torneo",
    ],
  },
  {
    tier: "silver",
    badge: "MEMBRESÍA CLUB",
    title: "ABONO SILVER",
    hasIntervalToggle: true,
    monthlyPrice: "$15 MXN / Mensual",
    semiannualPrice: "$80 MXN / Semestral",
    benefits: [
      "Tarjeta/Postal firmada por el equipo",
      "Boletos gratis de todo el torneo",
    ],
  },
  {
    tier: "standard",
    badge: "ESENCIAL",
    title: "ABONO ESTÁNDAR",
    hasIntervalToggle: true,
    monthlyPrice: "$9 MXN / Mensual",
    semiannualPrice: "$45 MXN / Semestral",
    benefits: ["Compra gratuita en todos tus boletos de los partidos"],
  },
];

export function SubscriptionsBoard() {
  const { user, openAccountModal } = useAccount();
  const [intervals, setIntervals] = useState<
    Record<"silver" | "standard", BillingInterval>
  >({
    silver: "monthly",
    standard: "monthly",
  });
  const [selectedPlan, setSelectedPlan] = useState<{
    plan: PlanConfig;
    interval: BillingInterval;
    priceLabel: string;
  } | null>(null);
  const confirmModalTitleId = useId();

  const handleSelectPlan = (plan: PlanConfig) => {
    const interval: BillingInterval =
      plan.tier === "gold"
        ? "semiannual"
        : intervals[plan.tier as "silver" | "standard"];

    const priceLabel =
      interval === "monthly" && plan.monthlyPrice
        ? plan.monthlyPrice
        : plan.semiannualPrice;

    if (!user) {
      openAccountModal(
        `Inicia sesión o crea tu cuenta para adquirir ${plan.title} (${priceLabel}).`,
      );
      return;
    }

    setSelectedPlan({ plan, interval, priceLabel });
  };

  return (
    <section
      id="abonos"
      className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="mb-10 text-center"
      >
        <h2 className="text-2xl font-extrabold tracking-tight text-white uppercase sm:text-3xl">
          ABONOS OFICIALES
        </h2>
        <p className="mt-2 text-sm text-[#A3B8AC]">
          Asegura tu lugar todo el torneo y disfruta beneficios exclusivos del
          club.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {PLANS.map((plan, index) => {
          const interval: BillingInterval =
            plan.tier === "gold"
              ? "semiannual"
              : intervals[plan.tier as "silver" | "standard"];

          const activePrice =
            interval === "monthly" && plan.monthlyPrice
              ? plan.monthlyPrice
              : plan.semiannualPrice;

          return (
            <motion.article
              key={plan.tier}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{
                duration: 0.45,
                delay: index * 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={cn(
                "glass-card relative flex flex-col justify-between rounded-2xl p-6 transition-transform duration-200 hover:-translate-y-1 sm:p-7",
                plan.featured
                  ? "border-amber-400/55 shadow-[0_20px_60px_rgba(0,0,0,0.55),0_0_40px_rgba(234,179,8,0.12)]"
                  : "border-[#1E5631]/45 shadow-[0_20px_50px_rgba(0,0,0,0.45)]",
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "text-[11px] font-bold tracking-[0.14em] uppercase",
                      plan.featured ? "text-amber-300" : "text-[#4ADE80]",
                    )}
                  >
                    {plan.badge}
                  </span>
                  {plan.featured ? (
                    <Award
                      className="h-5 w-5 text-amber-300"
                      aria-hidden="true"
                    />
                  ) : plan.tier === "silver" ? (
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
                  {plan.title}
                </h3>

                {plan.hasIntervalToggle && (
                  <div className="mt-4 inline-flex rounded-full border border-[#1E5631]/60 bg-[#07130C] p-1">
                    {(["monthly", "semiannual"] as const).map((option) => {
                      const active = interval === option;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() =>
                            setIntervals((prev) => ({
                              ...prev,
                              [plan.tier]: option,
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
                              layoutId={`sub-interval-${plan.tier}`}
                              transition={{
                                type: "spring",
                                stiffness: 400,
                                damping: 32,
                              }}
                              className="absolute inset-0 -z-10 rounded-full bg-[#00A84F]"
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
                        plan.featured ? "text-amber-300" : "text-[#4ADE80]",
                      )}
                    >
                      {activePrice}
                    </motion.p>
                  </AnimatePresence>
                </div>

                <ul className="mt-5 space-y-3 border-t border-[#1E5631]/35 pt-5">
                  {plan.benefits.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-[#A3B8AC]"
                    >
                      <CheckCircle2
                        className={cn(
                          "mt-0.5 h-4 w-4 shrink-0",
                          plan.featured ? "text-amber-300" : "text-[#4ADE80]",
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
                onClick={() => handleSelectPlan(plan)}
                className={cn(
                  "mt-7 w-full rounded-full py-3 text-xs font-bold transition",
                  plan.featured
                    ? "bg-[#00A84F] text-white shadow-[0_0_24px_rgba(0,168,79,0.4)] hover:bg-[#16A34A]"
                    : "border border-[#1E5631]/75 bg-[#07130C] text-white hover:border-[#4ADE80]/60 hover:bg-[#0F2218]",
                )}
              >
                Adquirir Abono
              </button>
            </motion.article>
          );
        })}
      </div>

      {/* Official payment brand logos */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.4 }}
        className="glass-card mt-6 flex flex-wrap items-center justify-center gap-8 rounded-2xl px-6 py-4"
      >
        <svg
          viewBox="0 0 96 32"
          className="h-6 w-auto"
          role="img"
          aria-label="Visa"
        >
          <path
            d="M14.2 6.2L9.4 25.8H3.8L1 9.6C0.8 8.6 0.5 8.1 0 7.8L0.2 7.2H8.4C9.5 7.2 10.4 7.9 10.6 9.1L12.5 19.8L17.6 7.2H23.1L14.2 6.2ZM36.2 19.4C36.2 14.2 29.1 13.9 29.1 11.6C29.1 10.9 29.8 10.1 31.3 9.9C32 9.8 34 9.7 36.3 10.8L37.2 6.6C35.9 6.1 34.3 5.7 32.3 5.7C27.2 5.7 23.6 8.4 23.6 12.3C23.6 15.2 26.2 16.8 28.2 17.8C30.2 18.8 30.9 19.4 30.9 20.3C30.9 21.7 29.2 22.3 27.6 22.3C24.9 22.3 23.3 21.6 22.1 21L21.1 25.4C22.4 26 24.7 26.5 27.1 26.5C32.6 26.5 36.2 23.8 36.2 19.4ZM50.1 25.8H55L50.7 6.2H46.2C45.2 6.2 44.3 6.8 43.9 7.7L36.2 25.8H41.8L42.9 22.7H49.7L50.1 25.8ZM44.4 18.4L47.2 10.7L48.8 18.4H44.4ZM29.4 6.2L25 25.8H19.7L24.1 6.2H29.4Z"
            fill="#FFFFFF"
          />
          <path d="M1 7.2L8.4 7.2C9.5 7.2 10.2 7.7 10.5 8.8L11.2 12.4L5.5 7.2H1Z" fill="#F7B600" />
        </svg>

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
      </motion.div>

      {/* Fase 4 Stripe Checkout Confirmation Modal */}
      <Modal
        open={Boolean(selectedPlan)}
        onClose={() => setSelectedPlan(null)}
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
              {selectedPlan.plan.title}
            </h3>
            <p className="mt-1 text-sm font-bold text-amber-300">
              {selectedPlan.priceLabel}
            </p>

            <ul className="mt-4 space-y-2 rounded-2xl border border-[#1E5631]/45 bg-[#07130C]/85 p-4">
              {selectedPlan.plan.benefits.map((benefit) => (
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
              Tu cuenta (<span className="text-white">{user?.email}</span>) está
              lista para completar el pago seguro mediante Stripe Checkout en la
              Fase 4.
            </p>

            <div className="mt-6 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="rounded-full border border-[#1E5631]/65 bg-[#07130C] px-4 py-2.5 text-xs font-semibold text-[#A3B8AC] hover:text-white"
              >
                Cerrar
              </button>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="rounded-full bg-[#00A84F] px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.4)] hover:bg-[#16A34A]"
              >
                Continuar (Stripe Fase 4)
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}
