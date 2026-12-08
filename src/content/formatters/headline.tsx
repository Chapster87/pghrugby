import { Fragment, type ReactNode } from "react"

/**
 * A headline: optional text, exactly one `<em>` run, optional text.
 *
 * Every part forbids `<` and `>`, so nothing else can be interpreted as markup.
 * A string with a nested, unclosed or unknown tag simply does not match and is
 * returned as text.
 */
const HEADLINE = /^([^<>]*)<em>([^<>]+)<\/em>([^<>]*)$/

/**
 * Turn a headline string into React nodes, honouring only `<em>`.
 *
 * The CMS stores the headline as plain copy with the stadium-gold words wrapped
 * in `<em></em>`. This is not HTML: React escapes every text fragment it is
 * given, so a stray `<script>` — or the whole of a malformed headline — renders
 * as visible characters and never executes. There is no
 * `dangerouslySetInnerHTML` anywhere in this path.
 *
 * @param title - The authored headline.
 * @returns The headline as text and at most one `<em>` element.
 */
export function parseHeadline(title: string): ReactNode {
  const match = title.match(HEADLINE)
  if (!match) return title

  const [, before, emphasis, after] = match

  return [
    before ? <Fragment key="before">{before}</Fragment> : null,
    <em key="emphasis">{emphasis}</em>,
    after ? <Fragment key="after">{after}</Fragment> : null,
  ]
}
