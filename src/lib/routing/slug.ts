/**
 * URL-friendly, lower-case slug for a human label: "Men's" -> "mens",
 * "D1" -> "d1", "Fall" -> "fall", "div_1" -> "div-1". Used to keep query params
 * clean while the CMS values stay untouched.
 * @param value - The raw label.
 * @returns The slug used in a query string.
 */
export function toSlug(value: string): string {
  return value
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
}

/**
 * Whether a raw value matches a query-string param. Both sides are slugged, so
 * either form works (`league=mens` and `league=Men's` both match "Men's").
 * @param value - The raw CMS value.
 * @param param - The raw query-string value.
 * @returns True when they slug to the same string.
 */
export function matchesSlug(value: string, param: string): boolean {
  return toSlug(value) === toSlug(param)
}
