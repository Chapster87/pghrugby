---
name: Pittsburgh Forge Rugby Club
description: Black-and-gold matchday system for a historic two-side rugby club
colors:
  stadium-gold: "#ffb81c"
  stadium-gold-light: "#ffd75e"
  anvil-black: "#222222"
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
    textColor: "{colors.anvil-black}"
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
    textColor: "{colors.anvil-black}"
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

<!-- impeccable:design-map -->
Name: Pittsburgh Forge Rugby Club
Colors: primary: stadium-gold #ffb81c; secondary: anvil-black #222222; tertiary: signal-red #c60c30; neutral: forge-grey-700 #495057; success: success-green #198754; info: info-blue #377cfb (+6 more in the sidecar)
Fonts: Oswald (display, headline, title); Noto Sans (body, label)
Spacing: xs 4px, sm 8px, md 16px, lg 24px, xl 32px
Radius: sm 4px, md 8px, lg 12px
North Star: "Forged Steel"
Rules:
- The Black-and-Gold Rule. Gold marks action and identity — primary buttons, the nav underline, links on dark.
- The Signal Red Rule. Red means something is wrong or required.
- The Oswald-For-Headings Rule. Headings are Oswald; body and UI are Noto Sans.
- The Flat-By-Default Rule. Surfaces are flat at rest.
Elevation:
- floating-menu: 0 12px 32px rgba(0, 0, 0, 0.45)
- badge-rest: 0 2px 8px rgba(0, 0, 0, 0.08)
Don't:
- Don't use Signal Red for emphasis, brand, or decoration.
- Don't introduce pill shapes or large corner radii.
- Don't add ambient shadows to resting cards.
- Don't set body copy in Oswald.
- Don't apply Lemon Milk casually; it is reserved for brand/display moments.
Do:
- Do use Stadium Gold for primary actions and the nav underline.
- Do set headings in Oswald and body/UI in Noto Sans.
- Do keep radii tight: 4px controls, 8px panels, 12px badges.
- Do space on the 8px grid.
- Do keep surfaces flat at rest and reserve shadows for floating elements and state.
Full: .impeccable/design-full.md (read a section when you need its detail)
