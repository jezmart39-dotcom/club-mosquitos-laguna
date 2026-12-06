"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleRewardDeliveredAction } from "@/modules/subscriptions/actions";
import type { AdminSubscriberRow } from "./queries";

interface AdminSubscribersModuleProps {
  subscribers: AdminSubscriberRow[];
  onRewardOptimisticChange: (subscriptionId: string, nextValue: boolean) => void;
  onNotify: (type: "success" | "error", text: string) => void;
}

type SubscriberTab = "gold" | "silver" | "standard" | "pending";

const TABS: { id: SubscriberTab; label: string }[] = [
  { id: "gold", label: "GOLD" },
  { id: "silver", label: "SILVER" },
  { id: "standard", label: "ESTÁNDAR" },
  { id: "pending", label: "PENDIENTES DE ENTREGA" },
];

const REWARD_COPY: Record<AdminSubscriberRow["tier"], string> = {
  gold: "Playera oficial autografiada + carta y postal",
  silver: "Tarjeta / postal firmada por el equipo",
  standard: "Boletos gratis de todo el torneo",
};

export function AdminSubscribersModule({
  subscribers,
  onRewardOptimisticChange,
  onNotify,
}: AdminSubscribersModuleProps) {
  const [activeTab, setActiveTab] = useState<SubscriberTab>("gold");
  const [isPending, startTransition] = useTransition();

  const filteredSubscribers = subscribers.filter((sub) => {
    if (activeTab === "pending") {
      return (
        sub.status === "active" &&
        (sub.tier === "gold" || sub.tier === "silver") &&
        !sub.reward_delivered
      );
    }
    return sub.tier === activeTab;
  });

  const handleToggleReward = (sub: AdminSubscriberRow) => {
    const nextValue = !sub.reward_delivered;
    onRewardOptimisticChange(sub.id, nextValue);

    startTransition(async () => {
      const result = await toggleRewardDeliveredAction({
        subscriptionId: sub.id,
        rewardDelivered: nextValue,
      });

      if (!result.ok) {
        onRewardOptimisticChange(sub.id, sub.reward_delivered);
        onNotify("error", result.error ?? "No se pudo actualizar el premio.");
        return;
      }

      onNotify(
        "success",
        result.message ?? "Estado de premio actualizado.",
      );
    });
  };

  return (
    <section
      id="admin-abonados"
      className="glass-card scroll-mt-24 rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-extrabold text-white">
          Abonados y Checklist de Premios
        </h2>

        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[#1E5631]/55 bg-[#07130C] p-1">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            const isPendingTab = tab.id === "pending";
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative rounded-full px-3.5 py-1.5 text-[11px] font-bold tracking-wider uppercase transition-colors",
                  active
                    ? isPendingTab
                      ? "text-amber-300"
                      : "text-white"
                    : isPendingTab
                      ? "text-amber-400/80 hover:text-amber-300"
                      : "text-[#A3B8AC] hover:text-white",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="admin-sub-tab"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className={cn(
                      "absolute inset-0 -z-10 rounded-full",
                      isPendingTab
                        ? "border border-amber-400/45 bg-amber-400/15"
                        : "bg-[#00A84F]",
                    )}
                  />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {filteredSubscribers.length === 0 ? (
          <p className="rounded-xl border border-[#1E5631]/30 bg-[#07130C]/60 px-4 py-6 text-center text-xs text-[#A3B8AC]">
            No hay abonados en esta categoría por el momento.
          </p>
        ) : (
          filteredSubscribers.map((sub) => {
            const showChecklist =
              sub.tier === "gold" || sub.tier === "silver";
            const intervalLabel =
              sub.billing_interval === "monthly" ? "Mensual" : "Semestral";

            return (
              <div
                key={sub.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1E5631]/40 bg-[#07130C]/85 px-4 py-3.5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-extrabold text-white">
                      {sub.subscriber_name}
                    </p>
                    <span className="rounded-full border border-[#1E5631]/60 bg-[#0C1D14] px-2 py-0.5 text-[10px] font-bold text-[#4ADE80] uppercase">
                      {sub.tier} • {intervalLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#A3B8AC]">
                    {sub.subscriber_email} —{" "}
                    {sub.reward_notes ?? REWARD_COPY[sub.tier]}
                  </p>
                </div>

                {showChecklist ? (
                  <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                    <span
                      className={cn(
                        "text-xs font-bold",
                        sub.reward_delivered
                          ? "text-[#4ADE80]"
                          : "text-amber-300",
                      )}
                    >
                      Premio entregado
                    </span>
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={sub.reward_delivered}
                      aria-label={`Premio entregado para ${sub.subscriber_name}`}
                      disabled={isPending}
                      onClick={() => handleToggleReward(sub)}
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-md border transition",
                        sub.reward_delivered
                          ? "border-[#4ADE80] bg-[#00A84F] text-white"
                          : "border-amber-400/70 bg-[#0C1D14] text-transparent hover:border-amber-300",
                      )}
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </label>
                ) : (
                  <span className="rounded-full border border-[#1E5631]/55 bg-[#0C1D14] px-3 py-1 text-[11px] font-semibold text-[#A3B8AC]">
                    Acceso digital activo
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
