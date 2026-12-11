import { describe, expect, it, vi } from "vitest"

import { RECAPTCHA_VERIFY_URL, verifyRecaptchaToken } from "./verify-recaptcha"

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
