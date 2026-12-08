import type { Demo } from "../types"
import ExternalMediaSpecimens from "./specimens"

const externalMediaDemo: Demo = {
  id: "external-media",
  title: "External media",
  description:
    "A Cloudinary image or video with an optional mobile source, rendered from fixtures through the canonical registry.",
  render: () => <ExternalMediaSpecimens />,
}

export default externalMediaDemo
