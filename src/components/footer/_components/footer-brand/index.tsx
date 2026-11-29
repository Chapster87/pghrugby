import { ArrowRight } from "lucide-react"

import AnchorLink from "@components/anchor-link"
import Heading from "@components/typography/heading"
import Crest from "@svg/Crest"

import s from "./style.module.css"

/**
 * The footer's brand block: the crest, the club name, a one-line positioning
 * statement, and a contact link.
 * @returns The brand block.
 */
export default function FooterBrand() {
  return (
    <div className={s.brand}>
      <Crest className={s.crest} />
      <div className={s.brandText}>
        <Heading level="h3" display="h4" variant="marketing" className={s.name}>
          Pittsburgh Forge Rugby Club
        </Heading>
        <p className={s.line}>
          A historic Pittsburgh club with a home for every player.
        </p>
        <AnchorLink
          href="/contact"
          afterText={<ArrowRight size={16} aria-hidden="true" />}
          className={s.contact}
        >
          Contact us
        </AnchorLink>
      </div>
    </div>
  )
}
