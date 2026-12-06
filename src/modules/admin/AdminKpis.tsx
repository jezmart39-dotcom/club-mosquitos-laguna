"use client";

import { motion } from "framer-motion";
import { Award, Banknote, Gift, Ticket } from "lucide-react";
import type { AdminKpis as AdminKpisType } from "./queries";

interface AdminKpisProps {
  kpis: AdminKpisType;
}

export function AdminKpis({ kpis }: AdminKpisProps) {
  const cards = [
    {
      label: "TOTAL ABONADOS",
      value: kpis.totalSubscribers.toLocaleString("es-MX"),
      subtext: `${kpis.goldCount} Gold · ${kpis.silverCount} Silver · ${kpis.standardCount} Estándar`,
      subtextColor: "text-[#4ADE80]",
      valueColor: "text-white",
      icon: Award,
      iconColor: "text-[#4ADE80]",
    },
    {
      label: "PREMIOS PENDIENTES DE ENTREGA",
      value: kpis.pendingRewardsCount.toLocaleString("es-MX"),
      subtext: "Playeras y postales Gold / Silver",
      subtextColor: "text-[#A3B8AC]",
      valueColor: "text-amber-400",
      icon: Gift,
      iconColor: "text-amber-400",
    },
    {
      label: "BOLETOS VENDIDOS ($5 MXN)",
      value: kpis.paidTicketsCount.toLocaleString("es-MX"),
      subtext: `$${kpis.paidTicketsRevenueMxn.toLocaleString("es-MX")} MXN recaudados`,
      subtextColor: "text-[#4ADE80]",
      valueColor: "text-white",
      icon: Banknote,
      iconColor: "text-[#4ADE80]",
    },
    {
      label: "BOLETOS RECLAMADOS POR ABONADOS",
      value: kpis.subscriberTicketsCount.toLocaleString("es-MX"),
      subtext: "Acceso gratuito validado",
      subtextColor: "text-[#A3B8AC]",
      valueColor: "text-white",
      icon: Ticket,
      iconColor: "text-[#4ADE80]",
    },
  ];

  return (
    <section
      aria-label="Indicadores clave del club"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <motion.article
            key={card.label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: index * 0.06 }}
            className="glass-card rounded-2xl p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[10px] font-bold tracking-[0.14em] text-[#A3B8AC] uppercase">
                {card.label}
              </p>
              <Icon
                className={`h-4 w-4 shrink-0 ${card.iconColor}`}
                aria-hidden="true"
              />
            </div>

            <p
              className={`mt-3 text-3xl font-black tracking-tight tabular-nums ${card.valueColor}`}
            >
              {card.value}
            </p>
            <p className={`mt-1.5 text-xs font-medium ${card.subtextColor}`}>
              {card.subtext}
            </p>
          </motion.article>
        );
      })}
    </section>
  );
}
