import { encode } from "html-entities"

/**
 * Contact-form payload validation and email composition.
 *
 * Pure and credential-free, so the route handler in
 * `src/app/api/send-contact-email/route.ts` stays a thin wrapper and these rules
 * are covered by the offline unit suite.
 */

/** Longest accepted values. Generous; a real inquiry fits well inside. */
const MAX_NAME_LENGTH = 200
const MAX_EMAIL_LENGTH = 254
const MAX_MESSAGE_LENGTH = 20_000

/**
 * The dropdown's option keys, their recipients and their subject lines.
 *
 * Each department has its own mailbox, so mail goes straight there rather than
 * through an `admin+…` alias. The keys are what the contact form posts as
 * `concerned_department`; changing an address reroutes real mail. `general` has
 * no `general@` mailbox — it is the club address.
 */
export const CONTACT_CONTEXTS = {
  general: {
    to: "club@pghrugby.com",
    subject: "General Club Inquiry",
  },
  "womens-membership": {
    to: "womensmembership@pghrugby.com",
    subject: "Women's Team Membership",
  },
  "mens-membership": {
    to: "mensmembership@pghrugby.com",
    subject: "Men's Team Membership",
  },
  "womens-matchsec": {
    to: "womensmatchsec@pghrugby.com",
    subject: "Women's Match Secretary",
  },
  "mens-matchsec": {
    to: "mensmatchsec@pghrugby.com",
    subject: "Men's Match Secretary",
  },
  website: {
    to: "web@pghrugby.com",
    subject: "Website Question or Technical Issue",
  },
} as const

export type ContactContextKey = keyof typeof CONTACT_CONTEXTS

/** Where an unknown or absent context goes. */
export const DEFAULT_CONTACT_CONTEXT: ContactContextKey = "general"

/** A validated contact-form submission. */
export interface ContactPayload {
  name: string
  email: string
  message: string
  context: ContactContextKey
}

/** Validation outcome: the payload, or a message safe to show the submitter. */
export type ContactPayloadResult =
  | { ok: true; value: ContactPayload }
  | { ok: false; error: string }

/**
 * Narrows a submitted `context` to a known key.
 *
 * @param value - Whatever arrived in the JSON body.
 * @returns The matching key, or `general` when it is missing or unknown.
 */
export function resolveContactContext(value: unknown): ContactContextKey {
  return typeof value === "string" && Object.hasOwn(CONTACT_CONTEXTS, value)
    ? (value as ContactContextKey)
    : DEFAULT_CONTACT_CONTEXT
}

/**
 * Checks that a submitted address looks like one address.
 *
 * Deliberately structural (one `@`, a dot in the domain, no whitespace, sane
 * length) rather than RFC-complete: the address is only used for the reply and
 * the From-side is the club's verified sender.
 *
 * @param value - Submitted email, of any type.
 * @returns `true` when it is a usable single address.
 */
export function isValidEmail(value: unknown): boolean {
  if (typeof value !== "string") return false
  const trimmed = value.trim()
  if (!trimmed || trimmed.length > MAX_EMAIL_LENGTH) return false
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(trimmed)
}

/**
 * Escapes a value for interpolation into the notification email's HTML.
 *
 * `html-entities` supplies the HTML5 entity table rather than a hand-rolled map,
 * so quotes and ampersands are covered by one well-tested implementation.
 *
 * @param value - Submitter-provided text.
 * @returns HTML-safe text (newlines are preserved; callers decide on `<br>`).
 */
export function escapeHtml(value: string): string {
  return encode(value, { level: "html5" })
}

/** Reads a field as trimmed text, tolerating any JSON type. */
function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : ""
}

/**
 * Makes a submitter's name safe to use as a `Reply-To` display name.
 *
 * Angle brackets would close or open the `<address>` group, and CR/LF would
 * start a new header; both become a single space, which is also collapsed.
 * The address itself is validated separately.
 *
 * @param name - Submitter-provided name.
 * @returns A display name with no brackets or line breaks.
 */
export function sanitizeDisplayName(name: string): string {
  return name.replace(/[<>\r\n]+/g, " ").replace(/\s+/g, " ").trim()
}

/**
 * Validates a contact-form body.
 *
 * Unknown contexts fall back to `general` (existing behaviour); the email must
 * look like an address; name and message must be non-blank and within size.
 *
 * @param body - Parsed JSON body, of any shape.
 * @returns The normalized payload or a submitter-facing error.
 */
export function parseContactPayload(body: unknown): ContactPayloadResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, error: "Invalid request body." }
  }

  const record = body as Record<string, unknown>
  const name = readString(record.name)
  const email = readString(record.email)
  const message = readString(record.message)

  if (!name) return { ok: false, error: "Enter your name." }
  if (name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: "Your name is too long." }
  }
  if (!isValidEmail(email)) {
    return { ok: false, error: "Enter a valid email address." }
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return { ok: false, error: "That message is too long." }
  }
  if (!message) return { ok: false, error: "Enter a message." }

  return {
    ok: true,
    value: {
      name,
      email,
      message,
      context: resolveContactContext(record.context),
    },
  }
}

/**
 * Builds the HTML body of the club notification email.
 *
 * Every submitted value is escaped before interpolation, and the message's
 * newlines become `<br>` *after* escaping so no markup survives either step.
 *
 * @param payload - The validated submission.
 * @returns HTML for the Resend `html` field.
 */
export function buildContactEmailHtml(
  payload: Pick<ContactPayload, "name" | "email" | "message">
): string {
  const name = escapeHtml(payload.name)
  const email = escapeHtml(payload.email)
  const message = escapeHtml(payload.message).replace(/\r?\n/g, "<br>")

  return `<p><strong>Name:</strong> ${name}</p>
      <p><strong>Email:</strong> ${email}</p>
      <p><strong>Message:</strong><br/>${message}</p>`
}
