import { Fragment } from "react"

import Link from "@/components/link"
import ExternalMediaBlockView from "@/content/_components/external-media"
import { parseHeadline } from "@/content/formatters/headline"
import type { HeroBlock, LinkButtonBlock } from "@/content/model"

import s from "./styles.module.css"

/**
 * One hero call to action, styled by its authored variant.
 *
 * The hero does not reuse the registry's `link_button` view: that view carries
 * the design system's generic button styles, while the hero's buttons are
 * stadium-gold or outlined over media. It reads the same canonical fields —
 * label, href, variant, open-in-new-tab — and renders its own markup.
 *
 * @param props.action - The canonical link button.
 * @param props.className - The hero's button classes.
 * @returns The anchor.
 */
function HeroAction({
  action,
  className,
}: {
  action: LinkButtonBlock
  className: string
}) {
  return (
    <Link
      href={action.href}
      openInNewTab={action.openInNewTab}
      variant={action.variant === "secondary" ? "secondary" : "primary"}
      className={className}
    >
      {action.label}
    </Link>
  )
}

/**
 * The homepage hero.
 *
 * Ported from the hand-built `.homepage` hero: full-bleed media under a dark
 * overlay, exactly one `<h1>` (the gold words are `<em>` in the copy), one
 * supporting line, up to two actions, and a dot-separated meta row.
 *
 * The media is forced eager (`priority`) because a hero is always above the
 * fold; the overlay keeps the subline above 4.5:1 even against a white frame.
 *
 * @param props.block - The canonical hero block.
 * @returns The hero section.
 */
export default function HeroBlockView({ block }: { block: HeroBlock }) {
  const primaryClass =
    block.primaryAction.variant === "secondary" ? s.secondary : s.primary
  const secondary = block.secondaryAction

  return (
    <section className={s.hero}>
      <div className={s.media}>
        <ExternalMediaBlockView block={block.media} />
      </div>
      <div className={s.overlay} aria-hidden />
      <div className={s.inner}>
        <div className={s.copy}>
          <h1 className={s.title}>{parseHeadline(block.title)}</h1>
          <p className={s.subline}>{block.subline}</p>

          <div className={s.actions}>
            <HeroAction action={block.primaryAction} className={primaryClass} />
            {secondary && (
              <HeroAction
                action={secondary}
                className={
                  secondary.variant === "secondary" ? s.secondary : s.primary
                }
              />
            )}
          </div>

          {block.meta.length > 0 && (
            <div className={s.meta}>
              {block.meta.map((item, index) => (
                <Fragment key={`${item}-${index}`}>
                  {index > 0 && <span className={s.dot} aria-hidden />}
                  <span>{item}</span>
                </Fragment>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
