import AnchorLink from "@/components/anchor-link"
import Link from "@/components/link"
import type { LinkCardBlock } from "@/content/model"

import s from "./styles.module.css"

/**
 * A headed side panel with an optional summary and a short row of links.
 *
 * The heading is a link only when the editor gave an `href`; otherwise it is
 * plain text, so the card cannot render a link that goes nowhere. The row of
 * links opens in the same tab, matching the legacy `.sideLinks` behaviour.
 *
 * `data-content-block` marks the root so a parent section can lay adjacent
 * cards out side by side without reaching into this component's scoped classes.
 *
 * @param props.block - The canonical link card block.
 * @returns The card.
 */
export default function LinkCardBlockView({
  block,
}: {
  block: LinkCardBlock
}) {
  const title = <h3 className={s.title}>{block.title}</h3>

  return (
    <article className={s.card} data-content-block="link_card">
      {block.href ? (
        <Link href={block.href} className={s.titleLink}>
          {title}
        </Link>
      ) : (
        title
      )}

      {block.summary ? <p className={s.summary}>{block.summary}</p> : null}

      {block.links.length > 0 ? (
        <div className={s.links}>
          {block.links.map((link) => (
            <AnchorLink
              key={link.id}
              href={link.href}
              openInNewTab={link.openInNewTab}
            >
              {link.label}
            </AnchorLink>
          ))}
        </div>
      ) : null}
    </article>
  )
}

