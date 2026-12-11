import { NextResponse } from "next/server"
import { Resend } from "resend"

import {
  CONTACT_CONTEXTS,
  buildContactEmailHtml,
  parseContactPayload,
  sanitizeDisplayName,
} from "@lib/contact/contact-message"
import { verifyRecaptchaToken } from "@lib/contact/verify-recaptcha"

/**
 * Contact-form email via Resend.
 * API key is server-only (RESEND_API_KEY) — never NEXT_PUBLIC_.
 * From-address must be a verified domain sender; submitter goes on replyTo.
 *
 * The Resend client is constructed **inside** the handler, after the key guard,
 * so a build with no `RESEND_API_KEY` (CI, a preview) never throws while Next
 * collects route config.
 */

const DEFAULT_FROM_EMAIL = "web@pghrugby.com"

/** Reads the raw reCAPTCHA token; it is verified, not part of the payload. */
function readRecaptchaToken(body: unknown): string {
  if (typeof body !== "object" || body === null) return ""
  const value = (body as Record<string, unknown>).recaptchaToken
  return typeof value === "string" ? value.trim() : ""
}

/** 400 with a submitter-facing message. */
function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 })
}

/**
 * POST /api/send-contact-email
 * Sends a club contact-form message via Resend once reCAPTCHA is verified.
 *
 * @param req - JSON body: { name, email, message, context, recaptchaToken }
 * @returns Success JSON or an error payload with HTTP status
 */
export async function POST(req: Request) {
  try {
    if (!process.env.RESEND_API_KEY) {
      return NextResponse.json(
        { error: "RESEND_API_KEY is not set" },
        { status: 500 }
      )
    }

    let body: unknown
    try {
      body = await req.json()
    } catch {
      return badRequest("Invalid request body.")
    }

    const parsed = parseContactPayload(body)
    if (!parsed.ok) return badRequest(parsed.error)

    const secret = process.env.GOOGLE_RECAPTCHA_SECRET_KEY
    if (!secret) {
      return badRequest("reCAPTCHA is not configured.")
    }

    // Netlify (and any proxy) appends the caller's address; the first hop is
    // the submitter. Google may use it in scoring.
    const remoteIp = req.headers.get("x-forwarded-for")?.split(",")[0]

    const verified = await verifyRecaptchaToken({
      secret,
      token: readRecaptchaToken(body),
      remoteIp,
    })
    if (!verified) {
      return badRequest("Please complete the reCAPTCHA and try again.")
    }

    const { name, email, message, context } = parsed.value
    const { to, subject: contextSubject } = CONTACT_CONTEXTS[context]
    const fromAddress = process.env.RESEND_FROM_EMAIL || DEFAULT_FROM_EMAIL
    const from = `Pittsburgh Forge Rugby Club <${fromAddress}>`
    const subject = `Website Message - From: ${contextSubject}`
    const html = buildContactEmailHtml({ name, email, message })

    // Header values cannot contain line breaks, and brackets would close the
    // address group; the name is submitter input.
    const replyName = sanitizeDisplayName(name)

    const resend = new Resend(process.env.RESEND_API_KEY)
    const data = await resend.emails.send({
      from,
      to,
      replyTo: replyName ? `${replyName} <${email}>` : email,
      subject,
      html,
    })

    if (data.error) {
      return NextResponse.json({ error: data.error }, { status: 500 })
    }
    return NextResponse.json({ success: true })
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
