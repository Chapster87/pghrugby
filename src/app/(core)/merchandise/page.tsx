import type { Metadata, ResolvingMetadata } from "next"

import Heading from "@components/typography/heading"
import Text from "@components/typography/text"
import SidebarLayout from "@layouts/sidebar"

import VendorCard from "./_components/vendor-card"
import {
  merchandiseIntro,
  merchandiseTitle,
  merchandiseVendors,
} from "./_data/vendors"

import contentStyles from "@styles/content.module.css"
import s from "./style.module.css"

const pageDescription =
  "Shop Pittsburgh Forge Rugby Club merchandise from World Rugby Shop, Steamroller Rugby Supply, and Threadless."

/**
 * Metadata for the `/merchandise` route: canonical URL, OpenGraph and Twitter
 * cards, matching the other static (core) pages.
 */
export async function generateMetadata(
  parent: ResolvingMetadata
): Promise<Metadata> {
  const url = new URL((await parent).metadataBase || "https://pghrugby.com")
  url.pathname = `/merchandise`

  return {
    title: `${merchandiseTitle} | Pittsburgh Forge Rugby Club`,
    description: pageDescription,
    alternates: {
      canonical: url.toString(),
    },
    openGraph: {
      title: `${merchandiseTitle} | Pittsburgh Forge Rugby Club`,
      description: pageDescription,
      url: url.toString(),
      type: "website",
    },
    twitter: {
      title: `${merchandiseTitle} | Pittsburgh Forge Rugby Club`,
      description: pageDescription,
    },
  } satisfies Metadata
}

/**
 * The static `/merchandise` page — links out to the club's external vendors.
 * Content lives in `_data/vendors.ts` (the DatoCMS page record was retired).
 */
export default function MerchandisePage() {
  return (
    <SidebarLayout>
      <div className={`${contentStyles.contentBlock} ${s.page}`}>
        <header className={s.header}>
          <Heading level="h1" className={s.pageHeading}>
            {merchandiseTitle}
          </Heading>
          <Text className={s.introText}>{merchandiseIntro}</Text>
        </header>

        {merchandiseVendors.length === 0 ? (
          <p className={s.empty}>
            Merchandise links are being updated — check back soon.
          </p>
        ) : (
          <ul className={s.vendorGrid}>
            {merchandiseVendors.map((vendor) => (
              <li key={vendor.id} className={s.vendorItem}>
                <VendorCard vendor={vendor} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </SidebarLayout>
  )
}
