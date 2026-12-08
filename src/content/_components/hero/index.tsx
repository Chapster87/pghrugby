import { Fragment } from "react"

import Link from "@/components/link"
import ExternalMediaBlockView from "@/content/_components/external-media"
import { parseHeadline } from "@/content/formatters/headline"
import type { HomepageHero, LinkButtonBlock } from "@/content/model"

import s from "./styles.module.css"

/**
 * The hero's button class for one authored action.
 *
 * `link_button.variant` is the only signal that distinguishes the two CTAs; the
 * hero does not add a field for it. Anything that is not explicitly
 * `"secondary"` renders as the primary button, so bad or absent data degrades to
 * the safe, high-contrast action.
 *
 * @param action - The canonical link button.
 * @returns The primary or secondary CSS-module class.
 */
function buttonClass(action: LinkButtonBlock): string {
  return action.variant === "secondary" ? s.secondary : s.primary
}

/**
 * One hero call to action.
 *
 * The hero does not reuse the registry's `link_button` view: that view carries
 * the design system's generic button styles, while the hero's buttons are
 * stadium-gold or outlined over media. It reads the canonical `label`, `href`
 * and `openInNewTab`, and styles itself through the passed class.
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
      className={className}
    >
      {action.label}
    </Link>
  )
}

/**
 * The homepage hero, rendered from a reusable hero record.
 *
 * Ported from the hand-built `.homepage` hero: full-bleed media under a dark
 * overlay, exactly one `<h1>` (the gold words are `<em>` in the copy), one
 * supporting line, up to two actions, and a dot-separated meta row.
 *
 * The media is forced eager (`priority`) because a hero is always above the
 * fold; the overlay keeps the subline above 4.5:1 even against a white frame.
 *
 * @param props.hero - The canonical hero record.
 * @returns The hero section.
 */
export default function HomepageHeroView({ hero }: { hero: HomepageHero }) {
  const secondary = hero.secondaryAction

  return (
    <section className={s.hero}>
      <div className={s.media}>
        <ExternalMediaBlockView block={hero.media} />
      </div>
      <div className={s.overlay} aria-hidden />
      <div className={s.inner}>
        <div className={s.copy}>
          <h1 className={s.title}>{parseHeadline(hero.title)}</h1>
          <p className={s.subline}>{hero.subline}</p>

          <div className={s.actions}>
            <HeroAction
              action={hero.primaryAction}
              className={buttonClass(hero.primaryAction)}
            />
            {secondary && (
              <HeroAction
                action={secondary}
                className={buttonClass(secondary)}
              />
            )}
          </div>

          {hero.meta.length > 0 && (
            <div className={s.meta}>
              {hero.meta.map((item, index) => (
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
