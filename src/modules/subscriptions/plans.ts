import type { BillingCycle, SubscriptionPlan } from "@/types/database";

export interface PlanPricingEntry {
  plan: SubscriptionPlan;
  billingCycle: BillingCycle;
  name: string;
  description: string;
  amountMxn: number;
  unitAmountCentavos: number;
  interval: "month";
  intervalCount: 1 | 6;
  priceLabel: string;
  stripeMinimumNote?: string;
  benefits: string[];
}

export const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  gold: "Abono Gold",
  silver: "Abono Silver",
  estandar: "Abono Estándar",
};

export const PLAN_BENEFITS: Record<SubscriptionPlan, string[]> = {
  gold: [
    "Playera del equipo autografiada por los jugadores de la plantilla",
    "Carta y postal de agradecimiento",
    "Boletos gratis de todo el torneo",
  ],
  silver: [
    "Tarjeta/Postal firmada por el equipo",
    "Boletos gratis de todo el torneo",
  ],
  estandar: ["Compra gratuita en todos tus boletos de los partidos"],
};

export const SUBSCRIPTION_CATALOG: Record<string, PlanPricingEntry> = {
  "gold:semestral": {
    plan: "gold",
    billingCycle: "semestral",
    name: "Abono Gold — Club Mosquitos Laguna",
    description:
      "Membresía semestral Gold con playera autografiada, carta/postal y boletos gratis todo el torneo.",
    amountMxn: 699,
    unitAmountCentavos: 69900,
    interval: "month",
    intervalCount: 6,
    priceLabel: "$699 MXN / Semestral",
    benefits: PLAN_BENEFITS.gold,
  },
  "silver:monthly": {
    plan: "silver",
    billingCycle: "monthly",
    name: "Abono Silver Mensual — Club Mosquitos Laguna",
    description:
      "Membresía mensual Silver con tarjeta/postal firmada y boletos gratis todo el torneo.",
    amountMxn: 15,
    unitAmountCentavos: 1500,
    interval: "month",
    intervalCount: 1,
    priceLabel: "$15 MXN / Mensual",
    benefits: PLAN_BENEFITS.silver,
  },
  "silver:semestral": {
    plan: "silver",
    billingCycle: "semestral",
    name: "Abono Silver Semestral — Club Mosquitos Laguna",
    description:
      "Membresía semestral Silver con tarjeta/postal firmada y boletos gratis todo el torneo.",
    amountMxn: 80,
    unitAmountCentavos: 8000,
    interval: "month",
    intervalCount: 6,
    priceLabel: "$80 MXN / Semestral",
    benefits: PLAN_BENEFITS.silver,
  },
  "estandar:monthly": {
    plan: "estandar",
    billingCycle: "monthly",
    name: "Abono Estándar Mensual — Club Mosquitos Laguna",
    description:
      "Membresía mensual Estándar con acceso gratuito a todos los partidos del torneo.",
    amountMxn: 10,
    unitAmountCentavos: 1000,
    interval: "month",
    intervalCount: 1,
    priceLabel: "$10 MXN / Mensual",
    stripeMinimumNote:
      "Stripe México requiere un cargo mínimo bancario de $10 MXN para pagos con tarjeta en suscripción mensual.",
    benefits: PLAN_BENEFITS.estandar,
  },
  "estandar:semestral": {
    plan: "estandar",
    billingCycle: "semestral",
    name: "Abono Estándar Semestral — Club Mosquitos Laguna",
    description:
      "Membresía semestral Estándar con acceso gratuito a todos los partidos del torneo.",
    amountMxn: 45,
    unitAmountCentavos: 4500,
    interval: "month",
    intervalCount: 6,
    priceLabel: "$45 MXN / Semestral",
    benefits: PLAN_BENEFITS.estandar,
  },
};

export function getPlanConfig(
  plan: SubscriptionPlan,
  billingCycle: BillingCycle,
): PlanPricingEntry | null {
  return SUBSCRIPTION_CATALOG[`${plan}:${billingCycle}`] ?? null;
}
