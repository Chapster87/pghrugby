/**
 * The Stripe publishable key for the account selected by `STRIPE_ENV`,
 * mirroring the server-side selector in `src/lib/checkout/stripe.ts`. The
 * browser-side surfaces (Checkout, Buy Buttons) must pair with the same account
 * their server-side counterpart uses.
 *
 * `NEXT_PUBLIC_*` vars are inlined at build time, so toggling accounts requires a
 * dev-server restart or rebuild.
 *
 * Server-safe: unlike `stripe-client.ts`, nothing here loads Stripe.js, so a
 * Server Component can read the key to configure a Stripe Buy Button.
 */
export const stripePublishableKey: string | undefined =
  (process.env.NEXT_PUBLIC_STRIPE_ENV === "live"
    ? process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_LIVE
    : process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY_TEST) ||
  process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
