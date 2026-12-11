"use client"

import React, { useRef, useState } from "react"
import ReCAPTCHA from "react-google-recaptcha"
import { ArrowUpRight } from "lucide-react"
import {
  FaFacebook,
  FaInstagram,
  FaLinkedinIn,
  FaTiktok,
  FaTwitter,
  FaYoutube,
} from "react-icons/fa6"

import Button from "@components/button"
import Field from "@components/field"
import Form from "@components/form"
import Link from "@components/link"
import Select from "@components/select"
import Heading from "@components/typography/heading"
import Text from "@components/typography/text"

import s from "./style.module.css"

export type SocialMedia = {
  facebookUrl?: string
  instagramUrl?: string
  twitterUrl?: string
  linkedinUrl?: string
  youtubeUrl?: string
  tiktokUrl?: string
}

type SocialLink = {
  name: string
  /** What following the link does, named in the network's own vocabulary. */
  action: string
  href: string
  icon: React.ReactNode
}

type Feedback = {
  tone: "success" | "error"
  title: string
  detail?: string
}

/**
 * The dropdown's options, kept as the same optgroups, labels and values as the
 * native `<select>` this replaced — the route maps these values to inboxes.
 */
const DEPARTMENTS = [
  {
    label: "General",
    options: [{ value: "general", label: "General Club Inquiry" }],
  },
  {
    label: "Membership",
    options: [
      { value: "womens-membership", label: "Women's Team Membership" },
      { value: "mens-membership", label: "Men's Team Membership" },
    ],
  },
  {
    label: "Match Scheduling",
    options: [
      { value: "womens-matchsec", label: "Women's Match Secretary" },
      { value: "mens-matchsec", label: "Men's Match Secretary" },
    ],
  },
  {
    label: "Website",
    options: [
      { value: "website", label: "Website Question or Technical Issue" },
    ],
  },
]

/**
 * Turns whatever the route failed with into one visitor-facing line. The route
 * returns `{ error }` with an HTTP error status, and a proxy or crash can return
 * no JSON at all, so this never throws and always has something to show.
 */
async function readServerMessage(
  response: Response
): Promise<string | undefined> {
  try {
    const body = await response.json()
    const error = body?.error
    if (typeof error === "string" && error) return error
    if (error && typeof error.message === "string" && error.message) {
      return error.message
    }
  } catch {
    // No JSON body — fall through to the generic message below.
  }
  return undefined
}

/**
 * The contact page's two contact routes. Social links lead — most visitors
 * reach the club there — followed by the email form, both built on the shared
 * form controls.
 *
 * @param socialsData - The club's social URLs from the DatoCMS social settings.
 */
export default function ContactForm({
  socialsData,
}: {
  socialsData?: SocialMedia
}) {
  const recaptchaRef = useRef<ReCAPTCHA>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const [department, setDepartment] = useState("general")
  const [captchaError, setCaptchaError] = useState("")
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [resetKey, setResetKey] = useState(0)

  const socialLinks: SocialLink[] = []
  if (socialsData?.facebookUrl) {
    socialLinks.push({
      name: "Facebook",
      action: "Message us",
      href: socialsData.facebookUrl,
      icon: <FaFacebook size={22} aria-hidden />,
    })
  }
  if (socialsData?.instagramUrl) {
    socialLinks.push({
      name: "Instagram",
      action: "Send a DM",
      href: socialsData.instagramUrl,
      icon: <FaInstagram size={22} aria-hidden />,
    })
  }
  if (socialsData?.twitterUrl) {
    socialLinks.push({
      name: "X",
      action: "Message us",
      href: socialsData.twitterUrl,
      icon: <FaTwitter size={22} aria-hidden />,
    })
  }
  if (socialsData?.linkedinUrl) {
    socialLinks.push({
      name: "LinkedIn",
      action: "Connect",
      href: socialsData.linkedinUrl,
      icon: <FaLinkedinIn size={22} aria-hidden />,
    })
  }
  if (socialsData?.youtubeUrl) {
    socialLinks.push({
      name: "YouTube",
      action: "Watch",
      href: socialsData.youtubeUrl,
      icon: <FaYoutube size={22} aria-hidden />,
    })
  }
  if (socialsData?.tiktokUrl) {
    socialLinks.push({
      name: "TikTok",
      action: "Watch",
      href: socialsData.tiktokUrl,
      icon: <FaTiktok size={22} aria-hidden />,
    })
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const recaptchaToken = recaptchaRef.current?.getValue()

    if (!recaptchaToken) {
      setCaptchaError("Please tick the box to confirm you're not a robot.")
      return
    }

    setCaptchaError("")
    setFeedback(null)
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)

    try {
      const response = await fetch("/api/send-contact-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(formData.get("name") ?? ""),
          email: String(formData.get("email") ?? ""),
          message: String(formData.get("message") ?? ""),
          context: department || "general",
          recaptchaToken,
        }),
      })

      const result = response.ok
        ? await response.json().catch(() => null)
        : null

      if (result?.success) {
        formRef.current?.reset()
        recaptchaRef.current?.reset()
        setDepartment("general")
        setResetKey((previous) => previous + 1)
        setFeedback({
          tone: "success",
          title: "Message sent.",
          detail:
            "Thanks — we've got it. We'll reply to the email address you gave us.",
        })
        return
      }

      setFeedback({
        tone: "error",
        title: "We couldn't send your message.",
        detail:
          (await readServerMessage(response)) ??
          "Please try again, or reach us on social media.",
      })
      recaptchaRef.current?.reset()
    } catch {
      setFeedback({
        tone: "error",
        title: "We couldn't send your message.",
        detail:
          "We couldn't reach the server. Check your connection and try again, or reach us on social media.",
      })
      recaptchaRef.current?.reset()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className={s.contactMethods}>
      <section className={s.socialPanel} aria-label="Social media">
        <div className={s.socialIntro}>
          <Heading level="h2" className={s.socialHeading}>
            Find us on social
          </Heading>
          <Text className={s.socialCopy}>
            The fastest way to reach the club. Follow the Forge and send us a
            message where you already are.
          </Text>
        </div>

        {socialLinks.length > 0 && (
          <ul className={s.socialLinks}>
            {socialLinks.map((link) => (
              <li key={link.name}>
                <Link href={link.href} openInNewTab className={s.socialLink}>
                  <span className={s.socialIcon}>{link.icon}</span>
                  <span className={s.socialText}>
                    <span className={s.socialName}>{link.name}</span>
                    <span className={s.socialAction}>{link.action}</span>
                  </span>
                  <ArrowUpRight
                    size={16}
                    aria-hidden
                    className={s.socialArrow}
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={s.formSection} aria-label="Email the club">
        <div className={s.formIntro}>
          <Heading level="h2" className={s.formHeading}>
            Send us a message
          </Heading>
          <Text className={s.formCopy}>
            Prefer email? Use the form below and we&apos;ll route your message
            to the right person.
          </Text>
        </div>

        <Form.Root onSubmit={handleSubmit} ref={formRef} key={resetKey}>
          <div className={s.fieldRow}>
            <Field.Root name="name">
              <div className={s.labelRow}>
                <Field.Label required>Name</Field.Label>
                <Field.Message match="valueMissing">
                  Please enter your name
                </Field.Message>
              </div>
              <Field.Control asChild>
                <input
                  type="text"
                  name="name"
                  placeholder="Your name"
                  required
                  autoComplete="name"
                />
              </Field.Control>
            </Field.Root>

            <Field.Root name="email">
              <div className={s.labelRow}>
                <Field.Label required>Email</Field.Label>
                <Field.Message match="valueMissing">
                  Please enter your email
                </Field.Message>
              </div>
              <Field.Control asChild>
                <input
                  type="email"
                  id="email"
                  name="email"
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                />
              </Field.Control>
            </Field.Root>
          </div>

          <Field.Root name="concerned_department" className={s.fieldFull}>
            <div className={s.labelRow}>
              <Field.Label
                id="contact-department-label"
                htmlFor="contact-department"
                required
              >
                What is this about?
              </Field.Label>
            </div>
            <Select.Root
              name="concerned_department"
              value={department}
              onValueChange={setDepartment}
            >
              <Select.Trigger
                id="contact-department"
                aria-labelledby="contact-department-label"
                className={s.controlWide}
              >
                <Select.Value placeholder="Choose a topic" />
                <Select.Icon />
              </Select.Trigger>
              <Select.Portal>
                <Select.Content>
                  <Select.Viewport>
                    {DEPARTMENTS.map((group) => (
                      <Select.Group key={group.label}>
                        <Select.Label>{group.label}</Select.Label>
                        {group.options.map((option) => (
                          <Select.Item key={option.value} value={option.value}>
                            <Select.ItemIndicator />
                            <Select.ItemText>{option.label}</Select.ItemText>
                          </Select.Item>
                        ))}
                      </Select.Group>
                    ))}
                  </Select.Viewport>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          </Field.Root>

          <Field.Root name="message" className={s.fieldFull}>
            <div className={s.labelRow}>
              <Field.Label required>Message</Field.Label>
              <Field.Message match="valueMissing">
                Please write a message
              </Field.Message>
            </div>
            <Field.Control asChild>
              <textarea
                id="message"
                name="message"
                className={s.controlWide}
                placeholder="What would you like to ask?"
                required
                rows={7}
              />
            </Field.Control>
          </Field.Root>

          <div className={s.captcha}>
            <ReCAPTCHA
              ref={recaptchaRef}
              sitekey={process.env.NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY}
            />
            {captchaError && (
              <p role="alert" className={s.captchaError}>
                {captchaError}
              </p>
            )}
          </div>

          {feedback && (
            <div
              role={feedback.tone === "error" ? "alert" : "status"}
              className={`${s.feedback} ${s[feedback.tone]}`}
            >
              <strong className={s.feedbackTitle}>{feedback.title}</strong>
              {feedback.detail && (
                <span className={s.feedbackDetail}>{feedback.detail}</span>
              )}
            </div>
          )}

          <Form.Submit asChild>
            <Button type="submit" isLoading={isSubmitting} className={s.submit}>
              {isSubmitting ? "Sending…" : "Send"}
            </Button>
          </Form.Submit>
        </Form.Root>
      </section>
    </div>
  )
}
