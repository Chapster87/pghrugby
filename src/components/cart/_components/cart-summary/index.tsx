"use client"

import { useId, useRef, useState } from "react"
import { useRouter } from "next/navigation"

import Button from "@components/button"
import {
  displayFor,
  formatMoney,
  type LineDisplay,
} from "@/lib/checkout/cart-display"
import type { CartLineError } from "@/lib/checkout/cart-pricing"
import type { CartDiscount } from "@/lib/checkout/sc7s-discount"
import { canUsePromotionCode } from "@/lib/checkout/sc7s-discount"

import { useCart } from "../../context"
import RefusedLines from "../refused-lines"
import s from "./style.module.css"

/**
 * The cart's summary footer — subtotal, the resolved discount, the promotion
 * code, per-line refusals, and the Checkout hand-off.
 *
 * Shared by the minicart flyout and the full `/cart` page so the totals and the
 * checkout path can never drift between the two surfaces
 * (`docs/agents/minicart-flyout-direction.md` § 8). The line cards themselves
 * are `CartLineCard`; the caller owns that list and the empty state.
 *
 * The pricing and discount arrive as props because they are resolved once above
 * both the cards and the summary (the same discount names each line's saving).
 *
 * @param props.pricing - Resolved sku → display pricing, used for the subtotal.
 * @param props.discount - The resolved SC7s discount, or null when there is none.
 * @param props.onBeforeNavigate - Called just before the Checkout push, so the
 *   flyout can close itself over the checkout page.
 */
export default function CartSummary({
  pricing,
  discount,
  onBeforeNavigate,
}: {
  pricing: Record<string, LineDisplay>
  discount: CartDiscount | null
  onBeforeNavigate?: () => void
}) {
  const { model, entries, cartRef, promotionCode, remove, setPromotionCode } =
    useCart()
  const router = useRouter()

  const [checkingOut, setCheckingOut] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  // Per-line refusals from the validate call — a sold-out line is named and
  // removable here rather than being silently dropped from the total.
  const [lineErrors, setLineErrors] = useState<CartLineError[]>([])
  // The promotion-code field is uncontrolled and commits on blur / Apply, so a
  // code is one persisted write rather than one per keystroke.
  const promotionRef = useRef<HTMLInputElement>(null)
  // The summary can be mounted twice at once (the `/cart` page and, over it, the
  // open flyout), so the field id must be unique per instance.
  const promotionId = useId()

  // The subtotal the summary shows is the display subtotal, so it agrees with
  // the line amounts beside it and with what Checkout will bill. The discount
  // row and the total subtract the resolved discount from it.
  const subtotal = model.lines.reduce(
    (sum, line) =>
      sum + displayFor(line.sku, pricing).unitAmount * line.quantity,
    0
  )
  const total = discount ? Math.max(subtotal - discount.amount, 0) : subtotal

  /**
   * Validates the browser-held cart before handing off to Stripe: the server
   * resolves every line against DatoCMS and answers a sold-out or unpriced line
   * with a per-line error, which the buyer clears by removing that line.
   *
   * Nothing is persisted here — the `carts` snapshot is written at session
   * build, so what `recordOrder` re-joins by `client_reference_id` is the
   * checkout-time cart.
   */
  const checkout = async () => {
    setCheckingOut(true)
    setCheckoutError(null)
    setLineErrors([])
    try {
      const res = await fetch("/api/checkout/cart", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cartRef, entries }),
      })
      const data = await res.json()
      if (!res.ok) {
        setCheckoutError(data.error ?? "Could not start checkout")
        setLineErrors(Array.isArray(data.errors) ? data.errors : [])
        return
      }
      onBeforeNavigate?.()
      router.push(`/checkout?cartRef=${encodeURIComponent(cartRef)}`)
    } catch {
      setCheckoutError("Network error starting checkout")
    } finally {
      setCheckingOut(false)
    }
  }

  /** Commits the field's current text to the cart; an empty field clears it. */
  const commitPromotionCode = () => {
    setPromotionCode(promotionRef.current?.value ?? "")
  }

  /** Removes a refused line (cascading, like any primary) and clears its error. */
  const removeRefusedLine = (entryId: string) => {
    remove(entryId)
    setLineErrors((previous) =>
      previous.filter((error) => error.entryId !== entryId)
    )
  }

  return (
    <footer className={s.foot}>
      <div className={s.subtotalRow}>
        <span>Subtotal</span>
        <span>{formatMoney(subtotal)}</span>
      </div>
      {discount && (
        <>
          <div className={s.discountRow}>
            <span>{discount.label}</span>
            <span>−{formatMoney(discount.amount)}</span>
          </div>
          <div className={s.totalRow}>
            <span>Total</span>
            <span>{formatMoney(total)}</span>
          </div>
        </>
      )}
      {/* Entered here and carried to the session build, which resolves it
          against Stripe and applies it only when the cart does not already
          qualify for the SC7s coupon. */}
      <form
        className={s.promo}
        onSubmit={(event) => {
          event.preventDefault()
          commitPromotionCode()
        }}
      >
        <label className={s.promoLabel} htmlFor={promotionId}>
          Promotion code
        </label>
        <div className={s.promoRow}>
          <input
            ref={promotionRef}
            id={promotionId}
            className={s.promoInput}
            type="text"
            name="promotionCode"
            defaultValue={promotionCode}
            placeholder="Add a code"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            onBlur={commitPromotionCode}
          />
          <Button variant="secondary" type="submit">
            Apply
          </Button>
        </div>
        {promotionCode && canUsePromotionCode(entries) && !discount && (
          <p className={s.promoNote}>
            “{promotionCode}” will be applied at checkout.
          </p>
        )}
      </form>
      <RefusedLines
        message={checkoutError}
        errors={lineErrors}
        onRemove={removeRefusedLine}
      />
      <Button
        size="large"
        className={s.checkout}
        isLoading={checkingOut}
        onClick={checkout}
      >
        Checkout
      </Button>
    </footer>
  )
}
