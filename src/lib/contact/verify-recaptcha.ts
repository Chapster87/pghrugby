/**
 * Server-side reCAPTCHA v2 verification.
 *
 * The token is only meaningful when Google confirms it against the site's
 * secret, so the route must never trust the browser's word that a challenge was
 * solved. Pure apart from the injected `fetch`, so the unit suite covers it
 * without network access.
 */

/** Google's verification endpoint for reCAPTCHA v2 ("I'm not a robot"). */
export const RECAPTCHA_VERIFY_URL =
  "https://www.google.com/recaptcha/api/siteverify"

/**
 * How long siteverify may take before the check fails closed.
 *
 * siteverify normally answers in ~200-300 ms; five seconds leaves room for a
 * slow path without letting a hanging request hold the submission open. A
 * timeout is a rejection, so no email is sent.
 */
export const RECAPTCHA_TIMEOUT_MS = 5_000

export interface VerifyRecaptchaOptions {
  /** Server-only secret (`GOOGLE_RECAPTCHA_SECRET_KEY`). */
  secret: string | undefined
  /** Token the browser generated for this submission (`recaptchaToken`). */
  token: string | undefined
  /** Submitter's address, forwarded to Google when known (`remoteip`). */
  remoteIp?: string | undefined
  /** Injected for tests; defaults to the global fetch. */
  fetcher?: typeof fetch
  /** Override for the abort timeout, in milliseconds. */
  timeoutMs?: number
}

/**
 * Asks Google whether a reCAPTCHA token is valid.
 *
 * Fails closed: a missing secret or token, a non-2xx answer, a malformed body,
 * a network error or exceeding the timeout all return `false` and no email is
 * sent.
 *
 * @param options - Secret, token, optional submitter IP and overrides.
 * @returns `true` only when Google answers `{ success: true }`.
 */
export async function verifyRecaptchaToken({
  secret,
  token,
  remoteIp,
  fetcher = fetch,
  timeoutMs = RECAPTCHA_TIMEOUT_MS,
}: VerifyRecaptchaOptions): Promise<boolean> {
  if (!secret?.trim() || !token?.trim()) return false

  const params = new URLSearchParams({ secret, response: token })
  if (remoteIp?.trim()) params.set("remoteip", remoteIp.trim())

  try {
    const response = await fetcher(RECAPTCHA_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    })

    if (!response.ok) return false

    const data = (await response.json()) as { success?: boolean } | null
    return data?.success === true
  } catch {
    return false
  }
}
