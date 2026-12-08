# The homepage hero is a reusable model

## Decision

The homepage hero is a **model**, `homepage_hero`, whose records editors author
once and reuse. The homepage holds a single optional `hero` **link** field to one
record; it does not embed the hero as a block.

- **Records are first-class content.** A hero can be picked from a link field,
  rendered on any page that offers one, and edited in one place.
- **One hero per page.** The hero is always the first thing on the page, so it is
  not part of an ordered section list. A single link expresses that.
- **The block registry stays block-only.** `src/content/registry.tsx` dispatches
  `ContentBlock` kinds. `HomepageHero` is not a `ContentBlock` and has no
  registry entry; the page reads its linked record and renders the hero view
  directly.
- **The hero's parts remain blocks.** Its media is a `single_block`
  `external_media_block`; its two actions are `single_block` `link_button`s
  (label, destination, variant). No new CTA model was invented.

## This reverses #201

#201 approved a page-scoped hero **block** authored inline in a homepage
`sections` field, and #203 was built on that. The owner has corrected the
requirement: he wants to author reusable hero records and point pages at them.
The block model and the `sections` field applied to `main` during that work are
removed by a guarded migration, after proving no published record used either.

The reversal is deliberate, not drift: reuse was the deciding requirement, and a
block cannot be referenced from a link field.

## Consequences

- Adding a reusable hero is a content operation: create a record, link it.
- A page can have no hero (`hero` is optional); the page renders nothing.
- Promoting other homepage content to a shared record is a separate decision in
  that component's own ticket; this ADR sets the precedent but does not decide
  them.
