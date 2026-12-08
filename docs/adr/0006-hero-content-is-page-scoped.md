# Hero content is page-scoped

The homepage hero is the first homepage section replacing the hand-built
`.homepage` markup, and the first block whose natural home is one page. #201
settled its architecture; this records the decision so later homepage sections
are not modelled by habit.

## Decision

- **The hero is a block, not a record.** It is authored inline in the
  homepage's ordered `sections` Modular Content field, which allows only the
  `hero` block. There is no shared hero record to pick from, and no Link field
  reaches it. Deleting the homepage deletes its hero with it.
- **The code registry stays global.** `src/content/registry.tsx` is a dispatch
  table — *if a block of kind X reaches the renderer, here is its component* —
  not a statement that every page may author one. What a page may contain is set
  by the `item_types` on its own Modular Content field.
- **Scoping for every other homepage component is decided in that component's
  own ticket.** The hero is page-scoped; nothing else inherits that call.
- **The split point is evidence, not expectation:** split the registry only when
  a kind can *never* appear outside one page. "Used on the homepage today" is not
  that signal, and with one block there is no evidence yet.

## CTA fields

The hero's two CTA fields (`primary_action`, `secondary_action`) are
`single_block` fields allowing the existing `link_button` block, not `links`
fields. A Link/Links field can only reference whole records — DatoCMS blocks
cannot be linked — and it carries no label or destination of its own. The
`link_button` block already carries `label`, `href`, `variant`, `size`,
`open_in_new_tab` and `classname`, is already allowed in the homepage's content
field, and is already registered. Reusing it keeps the hero a page-scoped block
rather than introducing a shared CTA model.

The hero renders its own button markup from that data: stadium-gold primary,
outlined secondary, 44 px targets. It does not delegate to the registry's
`link_button` view, whose styles are not the hero's.

## Consequences

- Content scoping lives in the `sections` field's validators; code sharing lives
  in the registry. They are different axes.
- Adding a block kind to `ContentBlock` still fails to compile until its renderer
  is registered, once, for the whole site.
- Reuse across pages stays a deliberate, additive step: promote the block to a
  model plus a `links` field when a second page genuinely needs the same
  content — not before.
