import Image from "next/image"
import { ExternalLink } from "lucide-react"

import Link from "@components/link"
import Heading from "@components/typography/heading"
import Text from "@components/typography/text"

import type { MerchandiseVendor } from "../../_data/vendors"
import s from "./style.module.css"

/**
 * One merchandise vendor: its logo (or a fallback badge), what it carries, and
 * an outbound button to its storefront.
 *
 * The call-to-action always opens in a new tab — the store is off-site, so the
 * visitor keeps the club page behind them.
 *
 * @param vendor - The vendor's copy, destination URL and optional logo asset
 */
export default function VendorCard({ vendor }: { vendor: MerchandiseVendor }) {
  return (
    <article className={s.card}>
      <div className={s.logoSlot}>
        {vendor.logo ? (
          <Image
            src={vendor.logo.src}
            alt={vendor.logo.alt}
            fill
            sizes="(min-width: 1025px) 320px, 90vw"
            className={s.logo}
          />
        ) : (
          <span className={s.fallbackBadge} aria-hidden="true">
            {vendor.initials}
          </span>
        )}
      </div>

      <div className={s.body}>
        <Heading level="h2" display="h3" className={s.name}>
          {vendor.name}
        </Heading>
        <Text className={s.description}>{vendor.description}</Text>
      </div>

      <Link
        href={vendor.url}
        openInNewTab
        buttonStyle
        variant="primary"
        className={s.cta}
      >
        {vendor.linkLabel}
        <ExternalLink size={16} aria-hidden="true" />
      </Link>
    </article>
  )
}
