"use client"

import React from "react"

import Skyline from "@svg/skyline/Skyline"

import FooterBrand from "./_components/footer-brand"
import FooterLinks from "./_components/footer-links"
import SocialLinks from "./_components/social-bar"
import { FormattedNavData, SocialMedia } from "./types"

import s from "./style.module.css"

/**
 * The site footer: the sponsor bar, a brand block, the CMS-driven link columns,
 * the social row, and the copyright line.
 * @param props.sponsorBar - The server-rendered sponsor bar.
 * @param props.socialMedia - Social URLs from ForgeCMS.
 * @param props.formattedNavData - Footer navigation from ForgeCMS.
 * @param props.year - The current year for the copyright line.
 * @returns The footer.
 */
export default function FooterClient({
  sponsorBar,
  socialMedia,
  formattedNavData,
  year,
}: {
  sponsorBar?: React.ReactNode
  socialMedia?: SocialMedia
  formattedNavData?: FormattedNavData
  year: number
}) {
  return (
    <>
      {sponsorBar}
      <footer id="site-footer" className={s.footer}>
        <div className={s.skylineWrap} aria-hidden="true">
          <Skyline className={s.skyline} />
        </div>
        <div className={s.footerInner}>
          <div className={s.footerTop}>
            <FooterBrand />
            <FooterLinks
              formattedNavData={formattedNavData as FormattedNavData}
            />
          </div>
          <div className={s.footerBottom}>
            <SocialLinks socialMedia={socialMedia as SocialMedia} />
            <p className={s.copyright}>
              © {year} Pittsburgh Forge Rugby Club · 501(c)(3) non‑profit
            </p>
          </div>
        </div>
      </footer>
    </>
  )
}
