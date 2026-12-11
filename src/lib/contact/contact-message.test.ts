import { describe, expect, it } from "vitest"

import {
  CONTACT_CONTEXTS,
  buildContactEmailHtml,
  isValidEmail,
  parseContactPayload,
  resolveContactContext,
  sanitizeDisplayName,
} from "./contact-message"

describe("resolveContactContext", () => {
  it("keeps every known dropdown key", () => {
    for (const key of Object.keys(CONTACT_CONTEXTS)) {
      expect(resolveContactContext(key)).toBe(key)
    }
  })

  it("falls back to general for unknown, missing or non-string values", () => {
    expect(resolveContactContext("not-a-real-department")).toBe("general")
    expect(resolveContactContext("")).toBe("general")
    expect(resolveContactContext(undefined)).toBe("general")
    expect(resolveContactContext(null)).toBe("general")
    expect(resolveContactContext(42)).toBe("general")
  })

  it("routes each department to its own mailbox", () => {
    // `general` has no general@ mailbox; the club address is its recipient.
    expect(CONTACT_CONTEXTS.general.to).toBe("club@pghrugby.com")
    expect(CONTACT_CONTEXTS["womens-membership"].to).toBe(
      "womensmembership@pghrugby.com"
    )
    expect(CONTACT_CONTEXTS["mens-membership"].to).toBe(
      "mensmembership@pghrugby.com"
    )
    expect(CONTACT_CONTEXTS["womens-matchsec"].to).toBe(
      "womensmatchsec@pghrugby.com"
    )
    expect(CONTACT_CONTEXTS["mens-matchsec"].to).toBe(
      "mensmatchsec@pghrugby.com"
    )
    expect(CONTACT_CONTEXTS.website.to).toBe("web@pghrugby.com")
  })
})

describe("isValidEmail", () => {
  it("accepts ordinary addresses", () => {
    expect(isValidEmail("someone@pghrugby.com")).toBe(true)
    expect(isValidEmail("first.last+tag@sub.example.co.uk")).toBe(true)
  })

  it("rejects values that are not a plausible email address", () => {
    expect(isValidEmail("")).toBe(false)
    expect(isValidEmail("nope")).toBe(false)
    expect(isValidEmail("nope@")).toBe(false)
    expect(isValidEmail("@example.com")).toBe(false)
    expect(isValidEmail("two words@example.com")).toBe(false)
    expect(isValidEmail("someone@example")).toBe(false)
    expect(isValidEmail(undefined)).toBe(false)
    expect(isValidEmail(42)).toBe(false)
    expect(isValidEmail(`${"a".repeat(250)}@example.com`)).toBe(false)
  })
})

describe("sanitizeDisplayName", () => {
  it("removes brackets and line breaks from a display name", () => {
    expect(sanitizeDisplayName(`X <evil@example.com>`)).toBe("X evil@example.com")
    expect(sanitizeDisplayName("Alex\r\nContact")).toBe("Alex Contact")
    expect(sanitizeDisplayName("  Alex   Contact  ")).toBe("Alex Contact")
  })

  it("leaves an ordinary name alone", () => {
    expect(sanitizeDisplayName("Alex O'Connor")).toBe("Alex O'Connor")
  })
})

describe("buildContactEmailHtml", () => {
  it("escapes HTML in submitted values", () => {
    const html = buildContactEmailHtml({
      name: `<script>alert("x")</script>`,
      email: `"><img src=x onerror=alert(1)>@example.com`,
      message: `<a href="javascript:alert(1)">click</a> & goodbye`,
    })

    expect(html).not.toContain("<script>")
    expect(html).not.toContain("<img")
    expect(html).not.toContain("<a href")
    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;")
    expect(html).toContain("&amp; goodbye")
  })

  it("turns message newlines into <br> after escaping", () => {
    const html = buildContactEmailHtml({
      name: "Alex",
      email: "alex@example.com",
      message: "line one\nline two\r\nline three",
    })

    expect(html).toContain("line one<br>line two<br>line three")
    // Only the template's own formatting whitespace is left in the message.
    const messageHtml = html.slice(html.indexOf("<br/>"))
    expect(messageHtml).not.toContain("\r")
    expect(messageHtml).not.toContain("\n")
  })
})

describe("parseContactPayload", () => {
  const valid = {
    name: "Alex Contact",
    email: "alex@example.com",
    message: "Hello there",
    context: "website",
  }

  it("accepts a complete payload and trims the fields", () => {
    const result = parseContactPayload({
      ...valid,
      name: "  Alex Contact  ",
      email: " alex@example.com ",
    })

    expect(result).toEqual({
      ok: true,
      value: {
        name: "Alex Contact",
        email: "alex@example.com",
        message: "Hello there",
        context: "website",
      },
    })
  })

  it("falls back to general for an unknown context", () => {
    const result = parseContactPayload({ ...valid, context: "bogus" })

    expect(result.ok && result.value.context).toBe("general")
  })

  it("rejects a malformed email", () => {
    const result = parseContactPayload({ ...valid, email: "not-an-email" })

    expect(result).toEqual({ ok: false, error: "Enter a valid email address." })
  })

  it("rejects missing or blank name and message", () => {
    expect(parseContactPayload({ ...valid, name: "   " })).toEqual({
      ok: false,
      error: "Enter your name.",
    })
    expect(parseContactPayload({ ...valid, message: undefined })).toEqual({
      ok: false,
      error: "Enter a message.",
    })
  })

  it("rejects a body that is not an object", () => {
    expect(parseContactPayload(null)).toEqual({
      ok: false,
      error: "Invalid request body.",
    })
    expect(parseContactPayload("hello")).toEqual({
      ok: false,
      error: "Invalid request body.",
    })
  })

  it("rejects over-long fields", () => {
    const result = parseContactPayload({
      ...valid,
      message: "x".repeat(20_001),
    })

    expect(result.ok).toBe(false)
  })
})
