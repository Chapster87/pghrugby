import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const resendSend = vi.hoisted(() =>
  vi.fn(async (_payload: unknown) => ({ data: { id: "email_1" }, error: null }))
)

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: resendSend }
  },
}))

import { POST } from "./route"

/** JSON POST helper against the route handler. */
function post(body: unknown) {
  return POST(
    new Request("http://localhost:8000/api/send-contact-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  )
}

const validPayload = {
  name: "Alex Contact",
  email: "alex@example.com",
  message: "Hello there",
  context: "website",
  recaptchaToken: "browser-token",
}

/** Stubs global fetch as Google's siteverify answering with `body`. */
function stubSiteverify(body: unknown) {
  const fetcher = vi.fn(async (_url: string, _init: RequestInit) => ({
    ok: true,
    status: 200,
    json: async () => body,
  }))
  vi.stubGlobal("fetch", fetcher)
  return fetcher
}

describe("POST /api/send-contact-email", () => {
  beforeEach(() => {
    process.env.RESEND_API_KEY = "re_test_key"
    process.env.GOOGLE_RECAPTCHA_SECRET_KEY = "recaptcha-test-secret"
    resendSend.mockClear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it("rejects with 400 and sends nothing when the reCAPTCHA token is missing", async () => {
    const fetcher = stubSiteverify({ success: true })

    const res = await post({ ...validPayload, recaptchaToken: undefined })

    expect(res.status).toBe(400)
    expect(fetcher).not.toHaveBeenCalled()
    expect(resendSend).not.toHaveBeenCalled()
  })

  it("rejects with 400 and sends nothing when Google rejects the token", async () => {
    stubSiteverify({ success: false, "error-codes": ["invalid-input-response"] })

    const res = await post(validPayload)

    expect(res.status).toBe(400)
    expect(resendSend).not.toHaveBeenCalled()
  })

  it("rejects with 400 when the server secret is missing", async () => {
    delete process.env.GOOGLE_RECAPTCHA_SECRET_KEY
    const fetcher = stubSiteverify({ success: true })

    const res = await post(validPayload)

    expect(res.status).toBe(400)
    expect(fetcher).not.toHaveBeenCalled()
    expect(resendSend).not.toHaveBeenCalled()
  })

  it("rejects with 400 when the email is malformed", async () => {
    stubSiteverify({ success: true })

    const res = await post({ ...validPayload, email: "not-an-email" })

    expect(res.status).toBe(400)
    expect(resendSend).not.toHaveBeenCalled()
  })

  it("returns 500 when Resend is not configured", async () => {
    delete process.env.RESEND_API_KEY
    // The client is constructed inside the handler after this guard, so the
    // import at the top of this file already proves a missing key does not
    // throw during a `next build` (the CI build gate runs with no key at all).

    const res = await post(validPayload)

    expect(res.status).toBe(500)
    expect(resendSend).not.toHaveBeenCalled()
  })

  it("sends to the mapped recipient with escaped HTML on a valid token", async () => {
    stubSiteverify({ success: true })

    const res = await post({
      ...validPayload,
      name: `<b>Alex</b>`,
      message: "line one\nline <script>alert(1)</script>",
    })

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ success: true })
    expect(resendSend).toHaveBeenCalledTimes(1)
    const sent = resendSend.mock.calls[0][0] as unknown as {
      to: string
      replyTo: string
      html: string
    }
    expect(sent.to).toBe("web@pghrugby.com")
    // Brackets are stripped from the display name, so the header keeps exactly
    // one address group.
    expect(sent.replyTo).toBe("b Alex /b <alex@example.com>")
    expect(sent.html).not.toContain("<script>")
    expect(sent.html).toContain("&lt;b&gt;Alex&lt;/b&gt;")
    expect(sent.html).toContain("line one<br>line &lt;script&gt;")
  })

  it("cannot break out of the Reply-To address group", async () => {
    stubSiteverify({ success: true })

    const res = await post({
      ...validPayload,
      name: `X <evil@example.com>\r\nBcc: victim@example.com`,
    })

    expect(res.status).toBe(200)
    const sent = resendSend.mock.calls[0][0] as unknown as { replyTo: string }
    expect(sent.replyTo).toBe(
      "X evil@example.com Bcc: victim@example.com <alex@example.com>"
    )
    expect(sent.replyTo.match(/</g)).toHaveLength(1)
    expect(sent.replyTo.match(/>/g)).toHaveLength(1)
    expect(sent.replyTo).not.toMatch(/[\r\n]/)
  })

  it("forwards the caller's address to siteverify", async () => {
    const fetcher = stubSiteverify({ success: true })

    const res = await POST(
      new Request("http://localhost:8000/api/send-contact-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.7, 10.0.0.1",
        },
        body: JSON.stringify(validPayload),
      })
    )

    expect(res.status).toBe(200)
    const init = fetcher.mock.calls[0][1] as unknown as { body: string }
    expect(new URLSearchParams(init.body).get("remoteip")).toBe("203.0.113.7")
  })
})
