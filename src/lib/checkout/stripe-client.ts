import { loadStripe, type Stripe } from "@stripe/stripe-js"
import { stripePublishableKey } from "./stripe-publishable-key"

/**
 * The browser's Stripe.js handle, shared by every embedded-Checkout surface.
 *
 * The publishable key comes from `stripe-publishable-key.ts`, which mirrors the
 * server-side `STRIPE_ENV` selector (`src/lib/checkout/stripe.ts`). The session is
 * created with the matching secret key, so the publishable key must come from the
 * same account pair.
 *
 * `NEXT_PUBLIC_*` vars are inlined at build time, so toggling accounts requires
 * a dev-server restart or rebuild. `loadStripe` is safe to call during SSR of a
 * client component — it only loads the script in the browser.
 */

/** Null when no publishable key is configured — the surfaces render a notice. */
export const stripePromise: Promise<Stripe | null> | null = stripePublishableKey
  ? loadStripe(stripePublishableKey)
  : null
