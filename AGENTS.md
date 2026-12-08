# Agents

Entry point for agent instructions in this repository (Zed loads this file at
the repo root). Coding conventions and domain rules follow.

## The repo

A single, self-contained Next.js application for the Pittsburgh Forge Rugby
Club, rooted at the repo root (`src/`, configs, `scripts/`, `migrations/`).
Commerce and content come from Stripe, DatoCMS, ForgeCMS, and Supabase
(`orders`/`carts`). Medusa, Strapi, and Sanity are removed — never reintroduce
them or their patterns. All changes stay within this repository.

### ForgeCMS is an external service

ForgeCMS runs as its own deployment (`cms.pghrugby.com`, repo
`Chapster87/pghrugby-cms`). This repo is a plain HTTP consumer of its
server-to-server Content Delivery API: a required server-only `CMS_GRAPHQL_URL`
plus `CMS_API_TOKEN` as the `x-api-key`, read through
`src/lib/forgecms/execute-query.ts`.

There is no admin subtree, no host seam, and no mounted core here. Content models
and custom field types (e.g. `standings_table`) live in the instance's
`src/extensions/**`. Never reintroduce a vendored core or an `/admin` mount.
Instance operations — the generator pin, update ritual, and what survives an
update — are recorded in `docs/agents/forgecms-instance-operations.md`.

### DatoCMS runs in a single environment

This site's DatoCMS project has **exactly one environment, `main`**. Work in it.

**Never create, fork, promote or destroy a DatoCMS environment without the
owner's explicit approval.** A fork is a schema-level copy of the entire project,
and the owner's stated preference is to work in a single environment — so the
fork-first migration ritual recorded in
`docs/agents/datocms-pdp-buckets-migration.md` § 4 is **superseded** by this rule.

Two operational consequences:

- `datocms migrations:run` **forks by default**. Pass `--in-place --allow-primary`
  to run against `main`, or you will create an environment without meaning to.
- A sandbox is not what makes a destructive migration safe — the migration's own
  guards are. A step that drops or renames a populated field must refuse to act
  until the data is confirmed present somewhere else, because a run that fails
  part-way through the primary has no rollback.

### Keep schema migrations; delete one-off data scripts

`migrations/*.ts` are the schema's only history. DatoCMS records *that* a
filename ran, not what it did — a record that lives inside the environment, so a
fork or restore carries the name whether or not the file survives. A deleted
script therefore leaves a restored or rebuilt environment unable to reach the
current schema. **Keep every applied schema migration**, including any whose
change a later migration reverses: the pair is what documents the history. Never
tidy them away, and do not squash them; there is no squash path that does not
need the files.

One-off data and import scripts **under `migrations/` (never anything wired into
`package.json`)** are the opposite. They are hand-run, they go stale, and a
second run corrupts data. Delete them once their effect is verified in
production, and leave an audit-trail comment on the migration that followed
noting what ran and that the scripts were removed, as the purge in #147 did.

## Coding conventions

- **Node is pinned by `.nvmrc`** to **`24`**, the Active LTS. Run `nvm use` before
  working here: Netlify reads the same file, and its docs warn that a local Node
  differing from the build image's causes build errors. The pin is what stops the
  runtime drifting — unpinned, Netlify pins the site to whatever its build image
  defaulted to at the time, invisibly.
- **Indentation**: 2 spaces, never tabs.
- **Variables**: `camelCase`; prefer `const` over `let`.
- **Comments**: JSDoc on functions explaining purpose, parameters, and return
  values; refrain from removing comments unrelated to your change (the owner
  leaves notes); mark future work with `@TODO:`.
- **Imports**: use `tsconfig.json` paths (`@/`, `@components/`, `@lib/`, …)
  where appropriate; React imports first, local imports second (alphabetized);
  blank line between third-party and local groups; CSS imports always last.
- **Styling**: CSS Modules (`style.module.css`, aliased `s`) for component
  styles; CSS variables for colors/fonts (see `src/styles/variables.css`);
  global styles in `src/styles` used sparingly.
- **CSS authoring**: nest children, states, and breakpoints inside the rule they
  modify — one selector, one block — instead of repeating class names at the top
  level. Mobile-first, using the custom-media vars in
  `src/styles/custom-media.css`. Font sizes, spacing, borders, and radii are px
  on an 8px grid; relative units only where the value is inherently relative
  (`ch` measures, unitless `line-height`, `%`/`aspect-ratio` for full-bleed
  media, `em` for tracking).
- **Types**: global types in `src/types`.
- **Optimization**: only optimize when a unit test exceeds 100ms; otherwise
  favor readability and existing patterns.

## Rules

Project-specific rules live in `.agents/rules/`:

- General guidelines — `.agents/rules/general-guidelines.md`
- Folder organization details — `.agents/rules/folder-organization.md`

Component styling, agent architecture, and completion checks are shared global
rules (see `~/.agents/rules/`).

### Git safety

- **Never use `git stash --all` (`-a`).** It includes ignored files and _removes
  them from the working tree_: `.env.local`, `.netlify/production.env`,
  `node_modules`, and `.local/` all vanish, and the app stops building. Use
  `git stash --include-untracked` (`-u`) when untracked files must be included,
  or scope the stash to explicit paths.
- After any stash, checkout, or rebase, confirm `.env.local` and `node_modules`
  still exist before running the app or tests.

## Agent skills

### Issue tracker

GitHub Issues (no PR triage). See `docs/agents/issue-tracker.md`.

Wayfinder maps and their tickets live in GitHub Issues. Tickets are created as **sub-issues of the map issue** (native GitHub sub-issues) — this is the standard procedure. Blocking edges use native issue links (`blocks` / `blocked by`).

### Triage labels

Canonical labels (needs-triage, needs-info, ready-for-agent, ready-for-human, wontfix). See `docs/agents/triage-labels.md`.

### Domain docs

Multi-context layout using `CONTEXT-MAP.md`. See `docs/agents/domain.md`.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
