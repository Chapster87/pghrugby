/**
 * The `<stripe-buy-button>` custom element, typed for JSX. The element itself is
 * defined by `https://js.stripe.com/v3/buy-button.js`, which the page that
 * renders a button must load once (`next/script`); defining it upgrades any
 * already-rendered element, so the script may arrive after the markup.
 */
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "stripe-buy-button": {
        "buy-button-id": string
        "publishable-key": string
      }
    }
  }
}

/**
 * A Stripe Buy Button: a hosted, Stripe-rendered button that opens Checkout for
 * one price pre-configured in the Stripe Dashboard. `buyButtonId` must belong to
 * the same Stripe account as `publishableKey`.
 *
 * The button is an iframe owned by Stripe, so its label and price come from the
 * Dashboard, not from this component.
 *
 * @param buyButtonId - Stripe Buy Button id, e.g. `buy_btn_1U7RqU...`
 * @param publishableKey - The account's publishable key (`pk_live_...`)
 */
export default function StripeBuyButton({
  buyButtonId,
  publishableKey,
}: {
  buyButtonId: string
  publishableKey: string
}) {
  return (
    <stripe-buy-button
      buy-button-id={buyButtonId}
      publishable-key={publishableKey}
    />
  )
}
