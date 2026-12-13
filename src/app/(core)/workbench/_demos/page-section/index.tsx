import type { Demo } from "../types"
import PageSectionSpecimens from "./specimens"

const pageSectionDemo: Demo = {
  id: "page-section",
  title: "Page section",
  description:
    "The page_section block: a themed band with an optional heading and a rich-text body that lays adjacent link cards side by side.",
  render: () => <PageSectionSpecimens />,
}

export default pageSectionDemo
