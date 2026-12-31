/**
 * The club's external merchandise vendors.
 *
 * The DatoCMS `merchandise` page record was retired in favour of a static
 * route; the copy and destinations below are lifted verbatim from the legacy
 * WordPress page (wp id 5062). All purchases are fulfilled off-site, so each
 * vendor is an outbound link and nothing here touches checkout.
 *
 * The logo files are the same assets the legacy page served, copied from the
 * live WordPress theme into `public/images/merch/`.
 */
export type MerchandiseVendor = {
  /** Stable key for the list. */
  id: string
  /** Vendor heading, e.g. "World Rugby Shop". */
  name: string
  /** What this store carries for the Forge. */
  description: string
  /** External storefront URL. */
  url: string
  /** Label for the outbound call-to-action button. */
  linkLabel: string
  /** Vendor logo, shown at the top of the card. */
  logo: {
    src: string
    alt: string
    width: number
    height: number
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
    description:
      "WRS is our main merch supplier. Match shorts and kits (when available) are sold here. There is also a wide selection of Forge branded apparel available.",
    url: "https://www.worldrugbyshop.com/collections/pittsburgh-forge-rugby",
    linkLabel: "World Rugby Shop",
    logo: {
      // The dark-lettering variant: the `-light` file's white lettering
      // disappears on the light card surface.
      src: "/images/merch/world-rugby-shop.png",
      alt: "World Rugby Shop logo",
      width: 452,
      height: 326,
    },
  },
  {
    id: "steamroller-rugby-supply",
    name: "Steamroller Rugby Supply",
    description:
      "SRS store offers more custom items with wider use of embroidery on things like names and the club crest.",
    url: "https://www.steamrollerrugby.com/pittsburgh-forge-rugby/",
    linkLabel: "Steamroller Store",
    logo: {
      src: "/images/merch/steamroller-rugby-supply.png",
      alt: "Steamroller Rugby Supply logo",
      width: 500,
      height: 326,
    },
  },
  {
    id: "threadless",
    name: "Threadless",
    description:
      "Threadless is a supplier for putting club made custom designs on merchandise and tees. We try to update with new designs regularly.",
    url: "https://pghrugby.threadless.com/",
    linkLabel: "Threadless Store",
    logo: {
      src: "/images/merch/threadless.png",
      alt: "Threadless logo",
      width: 500,
      height: 326,
    },
  },
]
