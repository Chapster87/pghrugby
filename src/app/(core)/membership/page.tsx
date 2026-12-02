import type { Metadata, ResolvingMetadata } from "next"
import Script from "next/script"

import { toMetaImageUrl, toRichText } from "@/content/datocms/adapter"
import { toIsoDate } from "@/content/formatters/date"
import { toPlainText } from "@/content/formatters/plain-text"
import { articleStructuredData } from "@/content/formatters/structured-data"
import RenderContent from "@/content/render-content"
import { stripePublishableKey } from "@/lib/checkout/stripe-publishable-key"
import { isDatocmsPreviewEnabled } from "@/lib/cms-preview"
import { executeQuery } from "@/lib/datocms/executeQuery"
import TierTable from "./_components/tier-table"
import { membershipQuery } from "./membership.query"

import contentStyles from "@/styles/content.module.css"
import s from "./style.module.css"

/**
 * The membership tiers and their payment surface.
 *
 * `buyButtonIds` are the Stripe Buy Buttons for each tier's monthly and yearly
 * price, created in the Stripe Dashboard for the account behind
 * `stripePublishableKey`. They replace the PayPal hosted buttons the page used
 * previously: PayPal's subscribe buttons are retired, and Stripe carries both the
 * one-off and the recurring checkout.
 *
 * @TODO: the button ids live in the live Stripe account, so they only render
 * under `NEXT_PUBLIC_STRIPE_ENV=live`. Mirroring them in test mode means creating
 * the same Buy Buttons in the Dashboard's test account and selecting by env.
 */
const membershipTiers = [
  {
    tierName: "Diamond Membership",
    annualDonation: "$250/month or $2,500/year",
    benefits: [
      "Spotlight media feature",
      "Name engraved on NEW plaque at Ruggers Pub",
      "Complementary reserved seating for FOUR at Annual Awards Gala",
      "SC7s Field Naming Rights",
    ],
    buyButtonIds: {
      monthly: "buy_btn_1U7RqUJdsCjn0Z6odIE0bfp7",
      yearly: "buy_btn_1U7Ru8JdsCjn0Z6o1knXmgQb",
    },
  },
  {
    tierName: "Platinum Membership",
    annualDonation: "$100/month or $1,000/year",
    benefits: [
      "Spotlight media feature",
      "Golf Outing Signage Recognition",
      "Name engraved on plaque at Ruggers",
    ],
    buyButtonIds: {
      monthly: "buy_btn_1U7cZMJdsCjn0Z6oZ9bsOSpE",
      yearly: "buy_btn_1U7ci9JdsCjn0Z6oAX7Dy1pJ",
    },
  },
  {
    tierName: "Gold Membership",
    annualDonation: "$50/month or $500/year",
    benefits: [
      "Newsletter recognition",
      "Complementary reserved seats for TWO at Annual Awards Gala",
    ],
    buyButtonIds: {
      monthly: "buy_btn_1U7cjqJdsCjn0Z6oK1hf8jxk",
      yearly: "buy_btn_1U7clkJdsCjn0Z6oiKDYe87f",
    },
  },
  {
    tierName: "Silver Membership",
    annualDonation: "$25/month or $250/year",
    benefits: ["Newsletter recognition"],
    buyButtonIds: {
      monthly: "buy_btn_1U7coTJdsCjn0Z6oHdj4fdZB",
      yearly: "buy_btn_1U7cnbJdsCjn0Z6oz7hA4TyB",
    },
  },
  {
    tierName: "Bronze Membership",
    annualDonation: "$15/month or $150/year",
    benefits: ["Newsletter recognition"],
    buyButtonIds: {
      monthly: "buy_btn_1U7cppJdsCjn0Z6o5dzs2Hxc",
      yearly: "buy_btn_1U7cpKJdsCjn0Z6oyT5Z4lqq",
    },
  },
]

/**
 * Generate metadata for the page.
 */
export async function generateMetadata(
  parent: ResolvingMetadata
): Promise<Metadata> {
  const isPreviewEnabled = isDatocmsPreviewEnabled()

  const { membership: page } = await executeQuery(membershipQuery, {
    variables: {},
    excludeInvalid: false,
    includeDrafts: isPreviewEnabled,
  })

  if (!page) {
    return {}
  }

  // Build canonical URL using current URL
  const url = new URL((await parent).metadataBase || "https://pghrugby.com")
  url.pathname = `/membership`

  const imageUrl = toMetaImageUrl(page.metaImage)
  const description = page.metaDescription || toPlainText(page.wpexcerpt)

  const structuredData = articleStructuredData({
    title: page.title,
    metaTitle: page.metaTitle,
    metaDescription: page.metaDescription,
    excerpt: page.wpexcerpt,
    imageUrl,
    canonicalUrl: page.canonicalUrl,
    publishedAt: page.creationDate,
    updatedAt: page._updatedAt,
    authorName: page.author?.name,
    path: "/membership",
  })

  return {
    title: page.metaTitle || `${page.title} | Pittsburgh Forge Rugby Club`,
    description: page.metaDescription || undefined,
    alternates: {
      canonical: page.canonicalUrl || url.toString(),
    },
    openGraph: {
      title: page.metaTitle || page.title || undefined,
      description: description || undefined,
      url: page.canonicalUrl || url.toString(),
      images: imageUrl ? [{ url: imageUrl }] : undefined,
      type: "article",
      publishedTime: toIsoDate(page.creationDate) || undefined,
      modifiedTime: toIsoDate(page._updatedAt) || undefined,
      authors: page.author?.name ? [page.author.name] : [],
    },
    twitter: {
      title: page.metaTitle || page.title || undefined,
      description: description || undefined,
      images: imageUrl ? [{ url: imageUrl }] : undefined,
    },
    other: {
      "application/ld+json": JSON.stringify(structuredData),
    },
  } satisfies Metadata
}

export default async function Membership() {
  const isPreviewEnabled = isDatocmsPreviewEnabled()

  const { membership: page } = await executeQuery(membershipQuery, {
    variables: {},
    excludeInvalid: false,
    includeDrafts: isPreviewEnabled,
  })

  if (!page) {
    return null
  }

  return (
    <div className={contentStyles.main}>
      <Script
        src="https://js.stripe.com/v3/buy-button.js"
        strategy="afterInteractive"
      />
      <div className={contentStyles.contentBlock}>
        <div className="prose">
          <h1 className={s.pageTitle}>{page.title}</h1>
          <RenderContent content={toRichText(page.content)} />
        </div>

        {membershipTiers.map((tier) => (
          <TierTable
            key={tier.tierName}
            tierName={tier.tierName}
            annualDonation={tier.annualDonation}
            benefits={tier.benefits}
            buyButtonIds={tier.buyButtonIds}
            publishableKey={stripePublishableKey}
          />
        ))}
      </div>
    </div>
  )
}
