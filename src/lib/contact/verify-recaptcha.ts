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

export interface VerifyRecaptchaOptions {
  /** Server-only secret (`GOOGLE_RECAPTCHA_SECRET_KEY`). */
  secret: string | undefined
  /** Token the browser generated for this submission (`recaptchaToken`). */
  token: string | undefined
  /** Injected for tests; defaults to the global fetch. */
  fetcher?: typeof fetch
}

/**
 * Asks Google whether a reCAPTCHA token is valid.
 *
 * Fails closed: a missing secret or token, a non-2xx answer, a malformed body
 * or a network error all return `false` and no email is sent.
 *
 * @param options - Secret, token and optional fetch implementation.
 * @returns `true` only when Google answers `{ success: true }`.
 */
export async function verifyRecaptchaToken({
  secret,
  token,
  fetcher = fetch,
}: VerifyRecaptchaOptions): Promise<boolean> {
  if (!secret?.trim() || !token?.trim()) return false

  try {
    const response = await fetcher(RECAPTCHA_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }).toString(),
      cache: "no-store",
    })

    if (!response.ok) return false

    const data = (await response.json()) as { success?: boolean } | null
    return data?.success === true
  } catch {
    return false
  }
}
