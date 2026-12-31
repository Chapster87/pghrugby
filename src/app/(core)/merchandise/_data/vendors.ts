/**
 * The club's external merchandise vendors.
 *
 * The DatoCMS `merchandise` page record was retired in favour of a static
 * route; the copy and destinations below are lifted verbatim from the legacy
 * WordPress page (wp id 5062). All purchases are fulfilled off-site, so each
 * vendor is an outbound link and nothing here touches checkout.
 *
 * The `logo` field is the owner's supplied asset slot (ticket #232). Until a
 * logo is provided the vendor card falls back to an initial badge, so the page
 * renders complete today.
 */
export type MerchandiseVendor = {
  /** Stable key for the list and the fallback badge. */
  id: string
  /** Vendor heading, e.g. "World Rugby Shop". */
  name: string
  /** Short monogram shown in the badge until a logo asset is supplied. */
  initials: string
  /** What this store carries for the Forge. */
  description: string
  /** External storefront URL. */
  url: string
  /** Label for the outbound call-to-action button. */
  linkLabel: string
  /** Owner-supplied logo asset, rendered in place of the initial badge. */
  logo?: {
    src: string
    alt: string
  }
}

/** Headline for the `/merchandise` page. */
export const merchandiseTitle = "Pittsburgh Forge Merchandise"

/** Intro copy shown under the page title. */
export const merchandiseIntro =
  "Below are links to each of the Forge's merchandise offerings. Offering from each vendor differs, and fulfills slightly different needs."

/** The external vendors, in the order the legacy page listed them. */
export const merchandiseVendors: MerchandiseVendor[] = [
  {
    id: "world-rugby-shop",
    name: "World Rugby Shop",
    initials: "WRS",
    description:
      "WRS is our main merch supplier. Match shorts and kits (when available) are sold here. There is also a wide selection of Forge branded apparel available.",
    url: "https://www.worldrugbyshop.com/collections/pittsburgh-forge-rugby",
    linkLabel: "World Rugby Shop",
  },
  {
    id: "steamroller-rugby-supply",
    name: "Steamroller Rugby Supply",
    initials: "SRS",
    description:
      "SRS store offers more custom items with wider use of embroidery on things like names and the club crest.",
    url: "https://www.steamrollerrugby.com/pittsburgh-forge-rugby/",
    linkLabel: "Steamroller Store",
  },
  {
    id: "threadless",
    name: "Threadless",
    initials: "TL",
    description:
      "Threadless is a supplier for putting club made custom designs on merchandise and tees. We try to update with new designs regularly.",
    url: "https://pghrugby.threadless.com/",
    linkLabel: "Threadless Store",
  },
]
