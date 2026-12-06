"use client"

import { useEffect, useRef, useState } from "react"
import clsx from "clsx"
import { X } from "lucide-react"

import Button from "@components/button"
import Sheet from "@components/sheet"
import {
  isCollectorEntry,
  isPricedLine,
  type CollectorEntry,
  type PricedLine,
} from "@/lib/checkout/cart-entries"

import { useLinePricing } from "../../_hooks/use-line-pricing"
import { useLineThumbnails } from "../../_hooks/use-line-thumbnails"
import { useCartDiscount } from "../../_hooks/use-cart-discount"
import { useCart } from "../../context"
import CartLineCard from "../cart-line-card"
import CartSummary from "../cart-summary"
import EditPanel from "../edit-panel"
import s from "./style.module.css"

/**
 * The minicart flyout — the storefront's only cart surface.
 *
 * One Sheet (a Radix Dialog) holding `view: cart | edit`, per
 * `docs/agents/minicart-flyout-direction.md` § 2 and
 * `docs/agents/registration-editing.md` § 5: choosing Edit swaps the same panel
 * to the collector form, so there is one focus scope and one dismiss contract
 * for the whole journey. It opens on add-to-cart and from the header trigger.
 *
 * Rendered by `CartProvider`, so it exists wherever the provider does and
 * animates over whatever page is showing.
 */
export default function MinicartFlyout() {
  const {
    model,
    open,
    setOpen,
    entries,
    cartRef,
    promotionCode,
    saveCollector,
  } = useCart()

  const [view, setView] = useState<"cart" | "edit">("cart")
  const [editingId, setEditingId] = useState<string | null>(null)
  // Only the return from the edit panel animates; the initial open rides in
  // with the sheet's own slide.
  const [returning, setReturning] = useState(false)
  const returnFocusId = useRef<string | null>(null)

  // Resolved only while the flyout is open: the resolution reaches Stripe, and
  // a closed flyout showing nothing should not cost a request per page load.
  const thumbnails = useLineThumbnails(
    open ? model.lines.map((line) => line.sku) : []
  )
  const pricing = useLinePricing(
    open ? model.lines.map((line) => line.sku) : []
  )

  // The SC7s additional-side discount the session build will apply, resolved
  // server-side and re-read on every cart edit so the row tracks the cart. It is
  // passed to both the cards (their per-line saving) and the summary.
  const discount = useCartDiscount(cartRef, entries, promotionCode, open)

  // A closed flyout always reopens on the cart list. Reset on the dismiss that
  // closes it rather than in an effect, so no state is set while rendering.
  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setView("cart")
      setEditingId(null)
      setReturning(false)
    }
    setOpen(next)
  }

  // Returning to the list focuses the Edit control that opened the panel, so the
  // journey round-trips without a mouse.
  useEffect(() => {
    if (view !== "cart") return
    const id = returnFocusId.current
    if (!id) return
    const timer = window.setTimeout(
      () => document.getElementById(id)?.focus(),
      0
    )
    return () => window.clearTimeout(timer)
  }, [view, editingId])

  const startEdit = (collectorId: string) => {
    returnFocusId.current = `cart-edit-${collectorId}`
    setReturning(false)
    setEditingId(collectorId)
    setView("edit")
  }

  const endEdit = () => {
    setEditingId(null)
    setView("cart")
    setReturning(true)
  }

  const collector: CollectorEntry | undefined =
    editingId !== null
      ? entries.find(
          (entry): entry is CollectorEntry =>
            isCollectorEntry(entry) && entry.id === editingId
        )
      : undefined
  const primary: PricedLine | undefined = collector
    ? entries.find(
        (entry): entry is PricedLine =>
          isPricedLine(entry) && entry.id === collector.parentId
      )
    : undefined

  const empty = model.primaries.length === 0

  return (
    <Sheet
      open={open}
      onOpenChange={handleOpenChange}
      title={view === "edit" ? "Edit registration" : "Your cart"}
    >
      {view === "edit" && collector && primary ? (
        <EditPanel
          key={collector.id}
          collector={collector}
          primary={primary}
          onSave={(answers, quantity) => {
            saveCollector(collector.id, answers, quantity)
            endEdit()
          }}
          onBack={endEdit}
        />
      ) : (
        <div className={clsx(s.cartView, returning && s.cartReturn)}>
          <header className={s.head}>
            <h2 className={s.headTitle}>
              Cart
              {model.itemCount > 0 && (
                <span className={s.headPill}>
                  {model.itemCount} {model.itemCount === 1 ? "item" : "items"}
                </span>
              )}
            </h2>
            <button
              type="button"
              className={s.close}
              onClick={() => handleOpenChange(false)}
              aria-label="Close cart"
            >
              <X size={20} aria-hidden />
            </button>
          </header>

          {empty ? (
            <div className={s.empty}>
              <div className={s.emptyCard}>
                <p className={s.emptyTitle}>Nothing here yet</p>
                <p className={s.emptyText}>
                  Add a ticket or registration and it will appear as a card.
                </p>
              </div>
              <Button
                variant="secondary"
                onClick={() => handleOpenChange(false)}
              >
                Keep browsing
              </Button>
            </div>
          ) : (
            <>
              <div className={s.body}>
                {model.groups.map((group) => (
                  <CartLineCard
                    key={group.key}
                    group={group}
                    thumbnails={thumbnails}
                    pricing={pricing}
                    discount={discount}
                    onEdit={startEdit}
                  />
                ))}
              </div>

              <div className={s.foot}>
                <CartSummary
                  pricing={pricing}
                  discount={discount}
                  onBeforeNavigate={() => handleOpenChange(false)}
                />
              </div>
            </>
          )}
        </div>
      )}
    </Sheet>
  )
}
