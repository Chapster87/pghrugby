import type { Demo } from "../types"
import HeroSpecimens from "./specimens"

const heroDemo: Demo = {
  id: "hero",
  title: "Hero",
  description:
    "The homepage hero: full-bleed media behind an overlay, one headline with gold emphasis, up to two actions and a dot-separated meta row.",
  render: () => <HeroSpecimens />,
}

export default heroDemo
