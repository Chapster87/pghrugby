"use client"

import Tooltip from "@components/tooltip"
import { FaFacebook, FaInstagram, FaXTwitter, FaYoutube } from "react-icons/fa6"

import type { SocialMedia } from "../../types"

import s from "./style.module.css"

/**
 * The footer's social links, each icon wrapped in a Radix tooltip so the
 * platform name is available on hover and focus.
 * @param props.socialMedia - The club's social URLs from ForgeCMS.
 * @returns The social row, or null when no URL is set.
 */
export default function SocialLinks({
  socialMedia,
}: {
  socialMedia: SocialMedia
}) {
  const items = [
    {
      key: "facebook",
      label: "Facebook",
      ariaLabel: "Facebook",
      href: socialMedia.facebook,
      Icon: FaFacebook,
    },
    {
      key: "instagram",
      label: "Instagram",
      ariaLabel: "Instagram",
      href: socialMedia.instagram,
      Icon: FaInstagram,
    },
    {
      key: "twitter",
      label: "X",
      ariaLabel: "X (formerly Twitter)",
      href: socialMedia.twitter,
      Icon: FaXTwitter,
    },
    {
      key: "youtube",
      label: "YouTube",
      ariaLabel: "YouTube",
      href: socialMedia.youtube,
      Icon: FaYoutube,
    },
  ].filter((item) => Boolean(item.href))

  if (items.length === 0) return null

  return (
    <Tooltip.Provider delayDuration={200}>
      <ul className={s.socialLinks} aria-label="Social media">
        {items.map(({ key, label, ariaLabel, href, Icon }) => (
          <li key={key}>
            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={ariaLabel}
                  className={s.socialLink}
                >
                  <Icon size={22} />
                </a>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content sideOffset={6}>
                  {label}
                  <Tooltip.Arrow />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </li>
        ))}
      </ul>
    </Tooltip.Provider>
  )
}
