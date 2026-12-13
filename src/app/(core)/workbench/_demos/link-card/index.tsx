import type { Demo } from "../types"
import LinkCardSpecimens from "./specimens"

const linkCardDemo: Demo = {
  id: "link-card",
  title: "Link card",
  description:
    "The link_card block: a bordered side panel with an optional linked heading, a summary and a row of links.",
  render: () => <LinkCardSpecimens />,
}

export default linkCardDemo
