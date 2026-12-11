import { describe, expect, it, vi } from "vitest"

import {
  RECAPTCHA_TIMEOUT_MS,
  RECAPTCHA_VERIFY_URL,
  verifyRecaptchaToken,
} from "./verify-recaptcha"

/** Builds a fake `fetch` that records its call and answers with `body`. */
function fakeFetch(body: unknown, status = 200) {
  return vi.fn(async () => ({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  }))
}

describe("verifyRecaptchaToken", () => {
  it("posts the secret and token to Google's siteverify endpoint", async () => {
    const fetcher = fakeFetch({ success: true })

    const ok = await verifyRecaptchaToken({
      secret: "server-secret",
      token: "browser-token",
      fetcher: fetcher as unknown as typeof fetch,
    })

    expect(ok).toBe(true)
    expect(fetcher).toHaveBeenCalledTimes(1)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(RECAPTCHA_VERIFY_URL)
    expect(init.method).toBe("POST")
    const params = new URLSearchParams(init.body as string)
    expect(params.get("secret")).toBe("server-secret")
    expect(params.get("response")).toBe("browser-token")
  })

  it("bounds the call with an abort timeout", async () => {
    const fetcher = fakeFetch({ success: true })

    await verifyRecaptchaToken({
      secret: "server-secret",
      token: "browser-token",
      fetcher: fetcher as unknown as typeof fetch,
    })

    const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(init.signal).toBeInstanceOf(AbortSignal)
    expect(RECAPTCHA_TIMEOUT_MS).toBe(5_000)
  })

  it("fails closed when the request is aborted", async () => {
    const fetcher = vi.fn(async (_url: string, init: RequestInit) => {
      if (init.signal?.aborted) throw new DOMException("aborted", "AbortError")
      throw new DOMException("The operation timed out.", "TimeoutError")
    })

    const ok = await verifyRecaptchaToken({
      secret: "server-secret",
      token: "browser-token",
      fetcher: fetcher as unknown as typeof fetch,
    })

    expect(ok).toBe(false)
  })

  it("forwards the submitter's address when it is known", async () => {
    const fetcher = fakeFetch({ success: true })

    await verifyRecaptchaToken({
      secret: "server-secret",
      token: "browser-token",
      remoteIp: "203.0.113.7",
      fetcher: fetcher as unknown as typeof fetch,
    })

    const [, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    const params = new URLSearchParams(init.body as string)
    expect(params.get("remoteip")).toBe("203.0.113.7")
  })

  it("returns false when Google says the token is invalid", async () => {
    const ok = await verifyRecaptchaToken({
      secret: "server-secret",
      token: "stale-token",
      fetcher: fakeFetch({ success: false, "error-codes": ["timeout-or-duplicate"] }) as unknown as typeof fetch,
    })

    expect(ok).toBe(false)
  })

  it("returns false when the response is not ok", async () => {
    const ok = await verifyRecaptchaToken({
      secret: "server-secret",
      token: "browser-token",
      fetcher: fakeFetch({ success: true }, 500) as unknown as typeof fetch,
    })

    expect(ok).toBe(false)
  })

  it("returns false when siteverify is unreachable", async () => {
    const fetcher = vi.fn(async () => {
      throw new Error("network down")
    })

    const ok = await verifyRecaptchaToken({
      secret: "server-secret",
      token: "browser-token",
      fetcher: fetcher as unknown as typeof fetch,
    })

    expect(ok).toBe(false)
  })

  it("does not call out when the secret or token is blank", async () => {
    const fetcher = fakeFetch({ success: true })

    expect(
      await verifyRecaptchaToken({
        secret: "",
        token: "browser-token",
        fetcher: fetcher as unknown as typeof fetch,
      })
    ).toBe(false)
    expect(
      await verifyRecaptchaToken({
        secret: "server-secret",
        token: "   ",
        fetcher: fetcher as unknown as typeof fetch,
      })
    ).toBe(false)
    expect(fetcher).not.toHaveBeenCalled()
  })
})
