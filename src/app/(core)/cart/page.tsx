"use client"

import { useState } from "react"
import Link from "next/link"

import {
  CartEditPanel,
  CartLineCard,
  CartSummary,
  useCart,
  useCartDiscount,
  useLinePricing,
  useLineThumbnails,
} from "@/components/cart"
import Heading from "@/components/typography/heading"
import {
  isCollectorEntry,
  isPricedLine,
  type CollectorEntry,
  type PricedLine,
} from "@/lib/checkout/cart-entries"
import contentStyles from "@/styles/content.module.css"

import s from "./styles.module.css"

/**
 * `/cart` — the full-page cart, the address the checkout and post-order pages
 * link back to.
 *
 * It renders the same surface as the minicart flyout from the same shared
 * pieces — `CartLineCard` for the grouped cards and `CartSummary` for the
 * totals, promotion code, and checkout hand-off — so the two cart views can
 * never disagree on a price or a line (`docs/agents/minicart-flyout-direction.md`
 * § 8). Unlike the flyout it survives on its own: a deep-linked, bookmarked, or
 * no-JS visitor gets the whole cart instead of an empty shell behind a drawer.
 *
 * Editing a registration swaps the page to the shared `CartEditPanel` inline,
 * mirroring the flyout's `view: cart | edit`.
 */
export default function CartPage() {
  const { model, entries, cartRef, promotionCode, saveCollector } = useCart()

  const skus = model.lines.map((line) => line.sku)
  const thumbnails = useLineThumbnails(skus)
  const pricing = useLinePricing(skus)
  const discount = useCartDiscount(cartRef, entries, promotionCode, true)

  const [editingId, setEditingId] = useState<string | null>(null)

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

  if (collector && primary) {
    return (
      <main className={s.page}>
        <div className={contentStyles.contentBlock}>
          <div className={s.editWrap}>
            <CartEditPanel
              key={collector.id}
              collector={collector}
              primary={primary}
              onSave={(answers, quantity) => {
                saveCollector(collector.id, answers, quantity)
                setEditingId(null)
              }}
              onBack={() => setEditingId(null)}
            />
          </div>
        </div>
      </main>
    )
  }

  const empty = model.primaries.length === 0

  return (
    <main className={s.page}>
      <div className={contentStyles.contentBlock}>
        <header className={s.header}>
          <Heading level="h1">Your cart</Heading>
          {model.itemCount > 0 && (
            <span className={s.count}>
              {model.itemCount} {model.itemCount === 1 ? "item" : "items"}
            </span>
          )}
        </header>

        {empty ? (
          <div className={s.empty}>
            <p className={s.emptyTitle}>Nothing here yet</p>
            <p className={s.emptyText}>
              Add a ticket or registration from any product page — they all land
              in the same cart.
            </p>
            <Link href="/" className={s.browse}>
              Keep browsing
            </Link>
          </div>
        ) : (
          <div className={s.layout}>
            <div className={s.cards}>
              {model.groups.map((group) => (
                <CartLineCard
                  key={group.key}
                  group={group}
                  thumbnails={thumbnails}
                  pricing={pricing}
                  discount={discount}
                  onEdit={setEditingId}
                />
              ))}
            </div>
            <aside className={s.summary}>
              <CartSummary pricing={pricing} discount={discount} />
            </aside>
          </div>
        )}
      </div>
    </main>
  )
}
