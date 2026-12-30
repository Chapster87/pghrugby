---
name: Pittsburgh Forge Rugby Club
description: Black-and-gold matchday system for a historic two-side rugby club
colors:
  stadium-gold: "#ffb81c"
  stadium-gold-light: "#ffd75e"
  anvil-black: "#222222"
  ink-black: "#000000"
  signal-red: "#c60c30"
  forge-grey-800: "#343a40"
  forge-grey-700: "#495057"
  forge-grey-600: "#6c757d"
  forge-grey-300: "#dee2e6"
  forge-grey-100: "#f8f9fa"
  chalk-white: "#ffffff"
  success-green: "#198754"
  info-blue: "#377cfb"
typography:
  display-marketing:
    fontFamily: "Oswald, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "clamp(48px, 7vw, 96px)"
    fontWeight: 500
    lineHeight: 0.92
    letterSpacing: "-0.01em"
  display:
    fontFamily: "Oswald, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 500
    lineHeight: 1.1
  headline:
    fontFamily: "Oswald, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 500
    lineHeight: 1.4
  title:
    fontFamily: "Oswald, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.1
  body:
    fontFamily: "Noto Sans, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Noto Sans, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    letterSpacing: "0.08em"
rounded:
  sm: "4px"
  md: "8px"
  lg: "12px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.stadium-gold}"
    textColor: "{colors.ink-black}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  button-primary-hover:
    backgroundColor: "{colors.stadium-gold-light}"
  button-secondary:
    backgroundColor: "{colors.forge-grey-800}"
    textColor: "{colors.chalk-white}"
    rounded: "{rounded.sm}"
    padding: "10px 16px"
  button-secondary-hover:
    backgroundColor: "#4b5563"
  field-control:
    backgroundColor: "{colors.chalk-white}"
    textColor: "{colors.ink-black}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
  badge:
    backgroundColor: "{colors.chalk-white}"
    textColor: "{colors.anvil-black}"
    rounded: "{rounded.lg}"
    padding: "8px 16px"
  nav-link:
    textColor: "{colors.chalk-white}"
    padding: "16px 0"
---

# Design System: Pittsburgh Forge Rugby Club

## Overview

**Creative North Star: "Forged Steel"**

The system is built on Pittsburgh's black-and-gold sports grammar: a near-black field, a single hot gold that behaves like stadium light, and condensed Oswald headlines that read like a matchday program. It is not a generic rugby template and not a polished SaaS product — it is a club that has been around, competes, and fields both a women's and a men's side.

The ambition is split by surface. Marketing surfaces (home, club story, matchday) lean gritty and proud: uppercase Oswald display type that climbs to `clamp(48px, 7vw, 96px)`, strong black/gold blocks, real photography, gold hairlines on section edges, and a gold rule that slides under a nav link like a scoreboard light. Data and commerce surfaces (standings, schedules, match archive, checkout, registration) lean sharp and modern: tight radii, high contrast, legible forms and tables, and no decoration competing with the task. Components are bold, structural, and direct — the page is a printed program, not a stack of floating cards.

Depth is deliberately flat. Surfaces sit on the page; shadows appear only on layers that genuinely float above it (menus, dialogs, sheets, tooltips, select menus, badges).

**Key Characteristics:**
- Black-and-gold palette with one red reserved for error and required states.
- Oswald for headings, Noto Sans for body and UI; Lemon Milk is loaded but held in reserve.
- Tight radii (4px controls, 8px panels, 12px badges); no pill shapes outside tiny status pills.
- Flat surfaces; shadows only for layers that float.
- 8px spacing grid, 1536px max container, 12px page gutters.
- Marketing headings are uppercase and fluid; app and prose headings stay compact and fixed.

## Colors

A black-and-gold palette with a single red signal; gold carries identity and action, black carries weight and text. A gold ramp (`--color-gold-100` through `--color-gold-900`) exists for tints such as playoff-row highlights, with the brand gold as the midpoint.

### Primary
- **Stadium Gold** (`--color-gold`): primary buttons, the nav underline, links on dark surfaces, focus rings, and brand accents. This is the club's voice.
- **Stadium Gold Light** (`--color-gold-400`): hover state for gold elements; never a resting fill.

### Secondary
- **Anvil Black** (`--color-grey-900`): body/section background on dark surfaces, dark panels, the header base.
- **Ink Black** (`--color-black`): text on light surfaces and on primary gold buttons.
- **Forge Grey 800** (`--color-grey-800`): secondary button fill, featured dropdown panels, tooltips.

### Tertiary
- **Signal Red** (`--color-red`): errors, invalid fields, required marks, and danger only.

### Neutral
- **Chalk White** (`--color-white`): page surface, field backgrounds, dialog backgrounds.
- **Forge Grey 100** (`--color-grey-100`): disabled fields, subtle fills, cta-block band background.
- **Forge Grey 300** (`--color-grey-300`): dividers, hairline borders.
- **Forge Grey 600** (`--color-grey-600`): placeholders and muted text.
- **Forge Grey 700** (`--color-grey-700`): borders on dark panels and dialog descriptions.
- **Success Green** / **Info Blue**: semantic status only (win results, informational markers).

### Named Rules
**The Black-and-Gold Rule.** Gold marks action and identity — primary buttons, the nav underline, links on dark. It is not a decorative wash; keep it to accents and primary actions.

**The Signal Red Rule.** Red means something is wrong or required. Never use it for emphasis, brand, or decoration.

## Typography

**Display Font:** Oswald (with Helvetica Neue, Helvetica, Arial, sans-serif)
**Body Font:** Noto Sans (with Helvetica Neue, Helvetica, Arial, sans-serif)
**Brand Face:** Lemon Milk is loaded and available for brand/display moments but is not currently applied anywhere. Reserve it; don't introduce it casually.

**Character:** Oswald's condensed weight gives headlines a matchday-program urgency; Noto Sans keeps long-form editorial and dense forms readable. The pairing is athletic without becoming a poster everywhere.

### Hierarchy
- **Marketing Display** (500, `clamp(48px, 7vw, 96px)`, 0.92, -0.01em, uppercase): campaign and home hero headlines only.
- **Marketing H1–H3** (500, `clamp(40px, 5vw, 64px)` / `clamp(32px, 4vw, 48px)` / `clamp(24px, 3vw, 32px)`, uppercase): marketing section headings; H4–H6 step back to fixed sizes (1.5rem / 1.25rem / 1.125rem), uppercase.
- **Display** (500, 2.5rem, 1.1): page and hero headlines in documents and app surfaces.
- **Headline** (500, 1.5rem, 1.4): section headings.
- **Title** (500, 1.125rem, 1.1): card and subsection titles.
- **Body** (400, 1rem, 1.6): prose, forms, and UI copy.
- **Label** (600, 0.875rem, 0.08em uppercase): group headings, eyebrow labels, dropdown group headers.

### Named Rules
**The Oswald-For-Headings Rule.** Headings are Oswald; body and UI are Noto Sans. Never set body copy in Oswald.

## Layout

A centered container capped at 1536px with 12px gutters. The system is mobile-first, with breakpoints at 320, 480, 640, 768, 1024, 1280, and 1536px. Spacing follows an 8px grid (4px for tight internal gaps), and prose keeps a comfortable measure rather than stretching to the container. Marketing surfaces drive type with fluid clamps; data surfaces stay dense, with table cells padded 8px 12px.

The header is sticky and translucent: a dark `rgba(0,0,0,0.45)` field with a 5px backdrop blur and a 2px gold bottom border. On large screens the crest sits above the nav and shrinks as the header sticks.

## Elevation & Depth

Flat by default. Depth is conveyed by tonal layering — Anvil Black against Chalk White — and by gold rules and hairlines, not by ambient shadows. Shadows are reserved for layers that genuinely float above the page (dropdowns, dialogs, sheets, tooltips, select menus) and for subtle state feedback such as badges.

### Shadow Vocabulary
- **floating-menu** (`box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45)`): navigation dropdowns and overlays.
- **dialog** (`box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2)`): centred modal dialog.
- **sheet** (`box-shadow: -12px 0 40px rgba(0, 0, 0, 0.28)`, bottom sheet `0 -12px 40px`): desktop drawer and mobile bottom sheet.
- **select-menu** (`box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15)`): select dropdown.
- **tooltip** (`box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2)`): tooltip bubble.
- **badge-rest** (`box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08)`): inline badges.
- **content-card** (`box-shadow: 0 0 8px 0 #000`): gold-bordered content card on dark surfaces.

### Named Rules
**The Flat-By-Default Rule.** Surfaces are flat at rest. Shadows appear only on floating elements and in response to state.

## Shapes

Tight, structural geometry. Controls and buttons use a 4px radius, menus and panels 8px, badges 12px, and the mobile bottom sheet rounds its top corners to 16px. Checkboxes and select items drop to 2px. Borders are thin (1px) and functional; the header uses a 2px gold rule as its one heavy line, and the CTA band carries a 2px gold hairline across its top edge. Circles appear only where geometry demands it — avatars, slider arrows, spinners, calendar day markers. No large rounding on cards or panels, and no pill shapes except tiny competition status pills.

## Components

### Buttons
- **Shape:** 4px radius, inline-flex, 8px gap, 600 weight, Noto Sans.
- **Primary:** Stadium Gold background, Ink Black text, `10px 16px` padding, 1rem, hover Stadium Gold Light.
- **Secondary:** Forge Grey 800 background, white text; hover `#4b5563`.
- **Sizes:** small `4px 8px` / 14px; large `12px 24px` / 18px.
- **States:** disabled at 50% opacity; loading swaps the label for a 16px currentColor spinner.
- **Focus:** 2px gold outline with offset on nav and cart controls.

### Chips / Badges
- **Style:** 12px radius, `8px 16px` padding, 500 weight, white card background, soft `0 2px 8px` shadow.
- **Competition pills:** 999px radius, gold background, anvil text, 10px uppercase bold.

### Cards / Containers
- **Corner Style:** 8px for menus and panels; content cards are square-cornered.
- **Background:** Anvil Black or Forge Grey 800 on dark surfaces; white on light; content card supports a light color scheme.
- **Shadow Strategy:** content cards carry a gold border and a close `0 0 8px` black halo; panels are flat (see Elevation & Depth).
- **Border:** 1px Forge Grey 700 on dark panels; 1px gold on the dark content card (2px in light scheme).
- **Internal Padding:** 16px (content card), 24px (dialog), 32px (CTA band).

### Inputs / Fields
- **Style:** 4px radius, 1px `#ccc` border, white background, `8px 12px` padding, max-width 420px, 1rem, 1.5 line-height.
- **Focus:** gold border with a 1px gold outline.
- **Error / Disabled:** Signal Red border and label on error; Forge Grey 100 background when disabled.
- **Select:** same trigger as a field, white 4px popover with grey-300 border and select-menu shadow; highlighted item grey-100.

### Navigation
- **Style:** sticky dark translucent header, 5px blur, 2px gold bottom border, crest shrinks when stuck.
- **Links:** 18px, 600 weight, white; hover slides a 3px gold underline in from the left (0.3s), active/open state holds it.
- **Dropdown:** Anvil Black panel, 8px radius, 1px Forge Grey 700 border, 20px padding, floating-menu shadow; sublinks 15px grey-100, gold on hover; group headings 11px uppercase gold.
- **Mobile:** full-screen Anvil Black overlay (white on light scheme), 18px links, accordion summaries with gold chevrons.

### Dialog & Sheet
- **Dialog:** white panel, 8px radius, 24px padding, 16px gap, width `min(500px, 95vw)`, dialog shadow, title 1.25rem 700, description grey-700, 50% black scrim.
- **Sheet:** 420px drawer sliding from the right on desktop; bottom sheet with 16px top radius and `88vh` max height below 768px; 280ms ease.

### Tables
- **Style:** full-width, border-collapse, ellipsized cells, `8px 12px` padding; header labels 18px.
- **States:** wins green, losses red, draws grey; playoff and focus rows highlight in gold-100 with a 3px inset gold edge.

## Do's and Don'ts

### Do:
- **Do** use Stadium Gold for primary actions and the nav underline.
- **Do** set headings in Oswald and body/UI in Noto Sans.
- **Do** keep radii tight: 4px controls, 8px panels, 12px badges.
- **Do** space on the 8px grid.
- **Do** keep surfaces flat at rest and reserve shadows for floating elements and state.
- **Do** use the uppercase fluid marketing ladder for hero and campaign headings.

### Don't:
- **Don't** use Signal Red for emphasis, brand, or decoration.
- **Don't** introduce pill shapes or large corner radii (tiny competition pills excepted).
- **Don't** add ambient shadows to resting cards and panels.
- **Don't** set body copy in Oswald.
- **Don't** apply Lemon Milk casually; it is reserved for brand/display moments.
