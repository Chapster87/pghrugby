import type { Demo } from "../types"
import CtaBlockSpecimens from "./specimens"

const ctaBlockDemo: Demo = {
  id: "cta-block",
  title: "CTA block",
  description:
    "The cta_block: a heading, optional copy and one shared link button, generic enough for a newsletter, volunteer call or donation.",
  render: () => <CtaBlockSpecimens />,
}

export default ctaBlockDemo
