import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import type {
  BillingCycle,
  Match,
  Subscription,
  SubscriptionPlan,
  SubscriptionStatus,
  Ticket,
} from "@/types/database";

export function generateTicketCode(): string {
  const token = randomBytes(3).toString("hex").toUpperCase();
  return `CML-2026-${token}`;
}

export function resolveAppBaseUrl(requestUrl?: string): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }
  if (requestUrl) {
    return new URL(requestUrl).origin;
  }
  return "http://localhost:3000";
}

export function extractPeriodEndIso(sub: Stripe.Subscription): string | null {
  const itemPeriodEnd = sub.items?.data?.[0]?.current_period_end;
  const legacyPeriodEnd = (
    sub as unknown as { current_period_end?: number | null }
  ).current_period_end;
  const epochSeconds =
    typeof itemPeriodEnd === "number"
      ? itemPeriodEnd
      : typeof legacyPeriodEnd === "number"
        ? legacyPeriodEnd
        : null;

  return epochSeconds ? new Date(epochSeconds * 1000).toISOString() : null;
}

export function mapStripeSubscriptionStatus(
  sub: Pick<Stripe.Subscription, "status" | "cancel_at_period_end">,
): SubscriptionStatus {
  if (sub.status === "canceled" || sub.cancel_at_period_end) {
    return "canceled";
  }
  if (sub.status === "past_due" || sub.status === "unpaid") {
    return "past_due";
  }
  return "active";
}

export async function syncSubscriptionFromStripe(
  stripeSub: Stripe.Subscription,
  forceDeleted = false,
): Promise<Subscription | null> {
  const adminClient = createAdminClient();
  const nextStatus: SubscriptionStatus = forceDeleted
    ? "canceled"
    : mapStripeSubscriptionStatus(stripeSub);
  const currentPeriodEnd = extractPeriodEndIso(stripeSub);
  const nowIso = new Date().toISOString();

  const { data: existing } = await adminClient
    .from("subscriptions")
    .select("*")
    .eq("stripe_subscription_id", stripeSub.id)
    .maybeSingle();

  if (!existing) {
    return null;
  }

  const { data: updated, error } = await adminClient
    .from("subscriptions")
    .update({
      status: nextStatus,
      current_period_end: currentPeriodEnd ?? existing.current_period_end,
      updated_at: nowIso,
    })
    .eq("id", existing.id)
    .select("*")
    .single();

  if (error) {
    console.error("[stripe:syncSubscriptionFromStripe] Supabase error:", error);
    return null;
  }

  revalidatePath("/");
  revalidatePath("/admin");
  return updated;
}

export type FulfillCheckoutResult =
  | { paid: false; type: null }
  | { paid: true; type: "subscription"; subscription: Subscription }
  | { paid: true; type: "ticket"; tickets: Ticket[]; match: Match | null };

function isSubscriptionPlan(value: string | undefined): value is SubscriptionPlan {
  return value === "gold" || value === "silver" || value === "estandar";
}

function isBillingCycle(value: string | undefined): value is BillingCycle {
  return value === "monthly" || value === "semestral";
}

async function fulfillSubscriptionCheckout(
  session: Stripe.Checkout.Session,
): Promise<FulfillCheckoutResult> {
  const metadata = session.metadata ?? {};
  const userId = metadata.user_id?.trim();
  const plan = metadata.plan?.trim();
  const billingCycle = metadata.billing_cycle?.trim();

  if (!userId || !isSubscriptionPlan(plan) || !isBillingCycle(billingCycle)) {
    throw new Error("Metadatos de suscripción incompletos en la sesión.");
  }

  const stripe = getStripe();
  const adminClient = createAdminClient();
  const nowIso = new Date().toISOString();

  const stripeCustomerId =
    typeof session.customer === "string"
      ? session.customer
      : (session.customer?.id ?? null);

  let stripeSubscription: Stripe.Subscription | null = null;
  if (typeof session.subscription === "string") {
    stripeSubscription = await stripe.subscriptions.retrieve(session.subscription);
  } else if (session.subscription) {
    stripeSubscription = session.subscription;
  }

  const stripeSubscriptionId = stripeSubscription?.id ?? null;
  const currentPeriodEnd = stripeSubscription
    ? extractPeriodEndIso(stripeSubscription)
    : null;
  const status: SubscriptionStatus = stripeSubscription
    ? mapStripeSubscriptionStatus(stripeSubscription)
    : "active";

  let savedSubscription: Subscription | null = null;

  if (stripeSubscriptionId) {
    const { data: existingByStripeId } = await adminClient
      .from("subscriptions")
      .select("*")
      .eq("stripe_subscription_id", stripeSubscriptionId)
      .maybeSingle();

    if (existingByStripeId) {
      const { data: updated, error } = await adminClient
        .from("subscriptions")
        .update({
          plan,
          billing_cycle: billingCycle,
          status,
          stripe_customer_id:
            stripeCustomerId ?? existingByStripeId.stripe_customer_id,
          current_period_end:
            currentPeriodEnd ?? existingByStripeId.current_period_end,
          updated_at: nowIso,
        })
        .eq("id", existingByStripeId.id)
        .select("*")
        .single();

      if (error || !updated) {
        throw new Error(
          error?.message ?? "No se pudo actualizar la suscripción.",
        );
      }
      savedSubscription = updated;
    } else {
      await adminClient
        .from("subscriptions")
        .update({ status: "canceled", updated_at: nowIso })
        .eq("user_id", userId)
        .eq("status", "active");

      const { data: inserted, error } = await adminClient
        .from("subscriptions")
        .insert({
          user_id: userId,
          plan,
          billing_cycle: billingCycle,
          status,
          reward_delivered: false,
          stripe_customer_id: stripeCustomerId,
          stripe_subscription_id: stripeSubscriptionId,
          current_period_end: currentPeriodEnd,
          updated_at: nowIso,
        })
        .select("*")
        .single();

      if (error || !inserted) {
        if (error?.code === "23505") {
          const { data: raced } = await adminClient
            .from("subscriptions")
            .select("*")
            .eq("stripe_subscription_id", stripeSubscriptionId)
            .single();
          if (raced) {
            savedSubscription = raced;
          }
        }
        if (!savedSubscription) {
          throw new Error(
            error?.message ?? "No se pudo guardar la suscripción.",
          );
        }
      } else {
        savedSubscription = inserted;
      }
    }
  } else {
    const { data: inserted, error } = await adminClient
      .from("subscriptions")
      .insert({
        user_id: userId,
        plan,
        billing_cycle: billingCycle,
        status,
        reward_delivered: false,
        stripe_customer_id: stripeCustomerId,
        stripe_subscription_id: null,
        current_period_end: currentPeriodEnd,
        updated_at: nowIso,
      })
      .select("*")
      .single();

    if (error || !inserted) {
      throw new Error(error?.message ?? "No se pudo guardar la suscripción.");
    }
    savedSubscription = inserted;
  }

  revalidatePath("/");
  revalidatePath("/admin");

  return {
    paid: true,
    type: "subscription",
    subscription: savedSubscription,
  };
}

async function fulfillTicketCheckout(
  session: Stripe.Checkout.Session,
): Promise<FulfillCheckoutResult> {
  const metadata = session.metadata ?? {};
  const matchId = metadata.match_id?.trim();
  const userId = metadata.user_id?.trim() || null;
  const buyerName = metadata.buyer_name?.trim() || "Aficionado";
  const buyerEmail =
    metadata.buyer_email?.trim() ||
    session.customer_details?.email ||
    session.customer_email ||
    "";
  const quantity = Math.max(
    1,
    Math.min(20, Number.parseInt(metadata.quantity || "1", 10) || 1),
  );

  if (!matchId || !buyerEmail) {
    throw new Error("Metadatos de boletos incompletos en la sesión.");
  }

  const adminClient = createAdminClient();
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? session.id);

  const [{ data: matchRow }, { data: existingTickets }] = await Promise.all([
    adminClient.from("matches").select("*").eq("id", matchId).maybeSingle(),
    adminClient
      .from("tickets")
      .select("*")
      .like("stripe_payment_intent_id", `${paymentIntentId}%`)
      .order("created_at", { ascending: true }),
  ]);

  if (existingTickets && existingTickets.length > 0) {
    return {
      paid: true,
      type: "ticket",
      tickets: existingTickets,
      match: matchRow ?? null,
    };
  }

  const rowsToInsert = Array.from({ length: quantity }, () => ({
    match_id: matchId,
    user_id: userId,
    buyer_name: buyerName,
    buyer_email: buyerEmail,
    ticket_type: "paid" as const,
    amount_paid_mxn: 5,
    ticket_code: generateTicketCode(),
    stripe_payment_intent_id: paymentIntentId,
  }));

  const { data: insertedTickets, error: insertError } = await adminClient
    .from("tickets")
    .insert(rowsToInsert)
    .select("*");

  let savedTickets: Ticket[] = insertedTickets ?? [];

  if (insertError) {
    if (insertError.code === "23505") {
      // Either another concurrent webhook inserted first, or a unique constraint exists on stripe_payment_intent_id.
      const { data: existingAfterRace } = await adminClient
        .from("tickets")
        .select("*")
        .like("stripe_payment_intent_id", `${paymentIntentId}%`)
        .order("created_at", { ascending: true });

      if (existingAfterRace && existingAfterRace.length >= quantity) {
        savedTickets = existingAfterRace;
      } else {
        const startIdx = existingAfterRace?.length ?? 0;
        const fallbackRows = Array.from(
          { length: quantity - startIdx },
          (_, offset) => {
            const idx = startIdx + offset;
            return {
              match_id: matchId,
              user_id: userId,
              buyer_name: buyerName,
              buyer_email: buyerEmail,
              ticket_type: "paid" as const,
              amount_paid_mxn: 5,
              ticket_code: generateTicketCode(),
              stripe_payment_intent_id:
                idx === 0 ? paymentIntentId : `${paymentIntentId}#${idx + 1}`,
            };
          },
        );

        const { data: retryInserted, error: retryError } = await adminClient
          .from("tickets")
          .insert(fallbackRows)
          .select("*");

        if (retryError) {
          throw new Error(retryError.message);
        }

        savedTickets = [...(existingAfterRace ?? []), ...(retryInserted ?? [])];
      }
    } else {
      throw new Error(insertError.message);
    }
  }

  revalidatePath("/");
  revalidatePath("/admin");

  return {
    paid: true,
    type: "ticket",
    tickets: savedTickets,
    match: matchRow ?? null,
  };
}

export async function fulfillCheckoutSession(
  sessionOrId: string | Stripe.Checkout.Session,
): Promise<FulfillCheckoutResult> {
  const stripe = getStripe();
  const session =
    typeof sessionOrId === "string"
      ? await stripe.checkout.sessions.retrieve(sessionOrId, {
          expand: ["subscription", "payment_intent"],
        })
      : sessionOrId;

  const isPaid =
    session.payment_status === "paid" ||
    session.payment_status === "no_payment_required" ||
    session.status === "complete";

  if (!isPaid) {
    return { paid: false, type: null };
  }

  const checkoutType = session.metadata?.type;
  if (checkoutType === "subscription") {
    return fulfillSubscriptionCheckout(session);
  }
  if (checkoutType === "ticket") {
    return fulfillTicketCheckout(session);
  }

  return { paid: false, type: null };
}
