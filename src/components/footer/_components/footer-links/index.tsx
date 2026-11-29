import Link from "next/link"

import Heading from "@/components/typography/heading"

import { FormattedNavData, NavItem } from "../../types"

import s from "./style.module.css"

/**
 * Columns rendered after the CMS order, whichever position the CMS gives them.
 * Keeping the club column last lets the two team columns share a row on mobile.
 */
const TRAILING_COLUMNS = ["club info"]

/**
 * Clean a CMS URL: keep route paths, drop a trailing hash placeholder.
 * @param url - The URL from the nav data.
 * @returns The cleaned URL.
 */
function cleanUrl(url: string): string {
  if (url.startsWith("/")) {
    return url
  }
  return url.endsWith("#") ? url.slice(0, -1) : url
}

/**
 * Move the trailing columns to the end, preserving the CMS order of the rest.
 * @param navigation - The mapped footer nav.
 * @returns The columns in render order.
 */
function orderColumns(navigation: NavItem[]): NavItem[] {
  const isTrailing = (item: NavItem) =>
    TRAILING_COLUMNS.includes(item.label.trim().toLowerCase())

  return [
    ...navigation.filter((item) => !isTrailing(item)),
    ...navigation.filter(isTrailing),
  ]
}

/**
 * The footer navigation columns, driven by the ForgeCMS footer nav.
 * @param props.formattedNavData - The mapped footer nav.
 * @returns The nav columns.
 */
export default function FooterLinks({
  formattedNavData,
}: {
  formattedNavData: FormattedNavData
}) {
  const { navigation } = formattedNavData
  const columns = orderColumns(navigation ?? [])

  return (
    <nav className={s.footerLinks} aria-label="Footer">
      {columns.map((item, index) => {
        const key = `${item.label}-${index}`
        const hasSubmenu = item.submenu && item.submenu.length > 0

        if (!hasSubmenu) {
          return (
            <div key={key} className={s.navGroup}>
              <Link
                href={cleanUrl(item.route || item.url)}
                className={s.navGroupLink}
              >
                {item.label}
              </Link>
            </div>
          )
        }

        return (
          <div key={key} className={s.navGroup}>
            <Heading level="h4" className={s.navGroupHeading}>
              {item.label}
            </Heading>
            <ul className={s.navGroupList}>
              {item.submenu.map((sub, subIdx) => (
                <li key={`${sub.label}-${subIdx}`}>
                  <Link
                    href={cleanUrl(sub.route || sub.url)}
                    className={s.navGroupLink}
                  >
                    {sub.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}
