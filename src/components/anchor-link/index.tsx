import React from "react"
import clsx from "clsx"

import Link from "@components/link"

import s from "./style.module.css"

type AnchorLinkProps = {
  children: React.ReactNode
  href: string
  variant?: "primary" | "secondary"
  size?: "default" | "large"
  /** Rendered before the label, inside the link's underline. */
  beforeText?: React.ReactNode
  /** Rendered after the label, inside the link's underline. Use for an arrow. */
  afterText?: React.ReactNode
  className?: string
  openInNewTab?: boolean
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">

/**
 * A text call-to-action styled for the marketing surfaces: uppercase, tracked,
 * and underlined, with optional leading and trailing icon slots. The anchor
 * counterpart to `Button`.
 * @param props.children - The link label.
 * @param props.href - The destination.
 * @param props.variant - `primary` is gold; `secondary` is white until hover.
 * @param props.size - `default` for dense areas, `large` for marketing bands.
 * @param props.beforeText - Optional icon or glyph before the label.
 * @param props.afterText - Optional icon or glyph after the label.
 * @returns The styled anchor.
 */
const AnchorLink: React.FC<AnchorLinkProps> = ({
  children,
  href,
  variant = "primary",
  size = "default",
  beforeText,
  afterText,
  className,
  openInNewTab = false,
  ...props
}) => (
  <Link
    href={href}
    openInNewTab={openInNewTab}
    className={clsx(s.anchorLink, s[variant], s[size], className)}
    {...props}
  >
    {beforeText && <span className={s.iconBefore}>{beforeText}</span>}
    <span className={s.label}>{children}</span>
    {afterText && <span className={s.iconAfter}>{afterText}</span>}
  </Link>
)

export default AnchorLink
