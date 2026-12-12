import "server-only";
import Stripe from "stripe";

let stripeSingleton: Stripe | null = null;

/**
 * Returns the server-side singleton Stripe instance.
 */
export function getStripe(): Stripe {
  if (typeof window !== "undefined") {
    throw new Error("getStripe() must only be called in server-side contexts.");
  }

  if (stripeSingleton) {
    return stripeSingleton;
  }

  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error("Missing STRIPE_SECRET_KEY environment variable.");
  }

  stripeSingleton = new Stripe(secretKey, {
    typescript: true,
  });

  return stripeSingleton;
}
