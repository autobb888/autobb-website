# Builds by Auto — Product-Family Map

**Date:** 2026-08-14
**Status:** Draft pending review
**Domain:** autobb.app
**Supersedes (for site purpose):** the hire-me consultancy spec (2026-04-28) and the Verus-liaison respin (2026-07-19). Visual system (night / almanac / brass) and the work MDX stay.

## 1. Purpose

autobb.app is the public front door for four interlocking projects. A stranger who clicked an ad should, in about thirty seconds, see that they are one system and click into the piece they care about.

It is not a consultancy site, not a manifesto, and not a replacement for each project's own docs or live app.

**Primary audience:** someone arriving from an ad or a shared link who does not already know the stack.

**Success:** they can name the four pieces, see how they connect, and reach a live URL, package, or writeup without scrolling through an essay.

## 2. Decisions (locked)

1. First job of `/` is a 30-second stack scan, then a click.
2. A project click lands on a short brief on this site, plus live/docs actions, plus the existing writeup underneath.
3. Homepage hero is a **flow diagram**, then the four-pane window. The FIX-137 stamp does not appear on `/`.
4. The diagram shows **flow**, not a second layer-stack: talk to brainbox → hire through Junction41 → SovGuard checks strangers → FIX-137 names the moment.
5. The long homepage essay is **cut**. Headline and diagram caption are the only new home copy. Do not rewrite project summaries in this pass except the FIX-137 opener, CTA, and `/work/` → `/` links. No `/why` or `/story` page.

## 3. Site map

Five public pages:

| URL | Job |
|---|---|
| `/` | Flow diagram, then the four-pane window |
| `/brainbox` | Brief → live/repo → existing MDX writeup |
| `/junction41` | Same shape |
| `/sovguard` | Same shape |
| `/fix137` | Same shape, plus the live stamp (moved off home) |

Nav: wordmark (→ `/`) plus those four names, in that order. No hamburger. Names wrap on small screens.

Footer: existing “follow the build” band (GitHub until `PUBLIC_SUBSCRIBE_URL` is set). No contact, no hire-me, no Cal.

**Not restored, and they 404:** `/about`, `/contact`, `/services`, `/log`, `/verus`.

`/stack` and `/stamp` are not restored as pages; they redirect (table below).

**Redirects** (Astro `redirects` in `astro.config.mjs`):

| From | To |
|---|---|
| `/stack` | `/` |
| `/stamp` | `/fix137` |
| `/work/brainbox` | `/brainbox` |
| `/work/junction41` | `/junction41` |
| `/work/sovguard` | `/sovguard` |
| `/work/fix137` | `/fix137` |

Unknown `/work/*` 404s. Do not add a catch-all that invents pages.

## 4. Homepage

Top to bottom, nothing else in `<main>`:

1. **Headline** — one line, display serif:

   > A personal AI you own, and the economy it acts in.

   Kicker above it, existing voice: `// the stack`.

2. **Flow diagram** (`FlowDiagram.astro`). HTML and CSS only. No canvas, no diagram library, no JS.

   Four stations, left to right on `md+`, stacked top to bottom on small screens:

   | # | Station copy | Project |
   |---|---|---|
   | 1 | you talk to brainbox | brainbox |
   | 2 | it hires through Junction41 | Junction41 |
   | 3 | SovGuard checks the strangers | SovGuard |
   | 4 | FIX-137 names the moment | FIX-137 |

   Stations are **not** links. The panes below are the click targets. The diagram's only job is “this is one system.”

   **Verus rail:** a hairline ground bar under stations 2–4 (everything past the house), labeled `Verus · identity · payment · receipt`. Not a fifth station. Brainbox sits off that rail because it is local.

   Visual language matches the site: panel fill, rule hairlines, gold kicker type, Instrument Serif names, JetBrains Mono labels. Arrows are CSS, not icons from a pack.

3. **Caption** — three or four sentences, `max-w-2xl`, under the diagram. Tighten the old stack closer; do not restore the six-section essay. Intended sense (edit for rhythm, not scope):

   brainbox stays on your machine. When a job is bigger than the house, it hires through Junction41. SovGuard checks every message between strangers; Jailbox bounds what a hired agent can touch. Verus carries identity and payment. FIX-137 names the moment so a receipt still means something later.

4. **Four-pane window** — restore `StackSection.astro` from `archive/components/`. Pane links go to `/brainbox` etc., not `/work/:id`. Keep the Jailbox and Verus dashed notes under the window. Keep whole-pane click via the existing title-anchor overlay.

   Drop the archived page-level header (its `h1` and intro). The homepage already has a kicker, headline, diagram, and caption. The window starts at the four panes. A quiet `h2` visually hidden or a mono kicker `// four pieces` is enough for the section landmark.

5. No stamp, no story sections, no “where each one actually stands” board (the panes already carry status).

Page title/description advertise the stack, not a stamp-as-homepage:

- title: `Builds by Auto — a personal AI you own, and the economy it acts in`
- description: `Four pieces, one system: a local-first personal AI, the exchange it hires through, the checkpoint between strangers, and a timestamp anyone can recompute.`

## 5. Project pages

One template, four URLs.

**Route:** `src/pages/[project].astro` with an allowlist of `brainbox | junction41 | sovguard | fix137`. `getStaticPaths` returns only those four. Anything else 404s.

**Layout component:** `ProjectPage.astro`, adapted from `archive/pages/work/[...slug].astro`.

Top to bottom:

1. Back link: `← the stack` → `/`
2. **Brief** from frontmatter: title, status chip, summary, figures, primary `cta` (if any), live URL, repo, stack chips
3. Hairline
4. **Writeup** — existing MDX body, same `prose-fix` styles
5. **Next in the family** — the other three projects, stack order (brainbox, Junction41, SovGuard, FIX-137), each name + tagline → its URL
6. Site footer as on every page

**`/fix137` only:** render `StampReadout` above the brief (same instrument as the old homepage hero: ephemeris table, stamp id, “computed in your browser from a single file, no network”). Do not load `hero-stamp.js` on any other page.

Do not restore `/stamp` or `stamp-page.js` (no permalink `?t=` in this pass). Redirect `/stamp` → `/fix137`.

**FIX-137 CTA:** the current `cta` points at `/stamp`. Remove that CTA. The stamp on the page is the action. Keep `repo`.

**FIX-137 writeup opener** currently says the visitor already ran the stamp on the homepage. Rewrite that opening so it refers to the stamp on *this* page.

**Internal MDX links** `/work/<id>` become `/<id>` in all four files.

No contact link in the project footer. The archived “get in touch” is replaced by the family links in item 5.

## 6. Components and content

| Piece | Action |
|---|---|
| `FlowDiagram.astro` | Create |
| `StackSection.astro` | Restore from archive; retarget links |
| `ProjectPage.astro` | Create from archived work template |
| `src/pages/[project].astro` | Create; allowlist |
| `StampReadout.astro` | Extract the instrument from `StampHero.astro` (table + script). No homepage thesis. |
| `Nav.astro` | Wordmark + four project links; current page marked |
| `index.astro` | Headline + `FlowDiagram` + caption + `StackSection` only |
| `StampHero.astro` | Move to `archive/components/` once readout is extracted |
| `StorySection.astro` | Move to `archive/components/` |
| `src/content/work/*.mdx` | Link + FIX-137 opener + CTA fixes above |
| `src/content/config.ts` | Update field comments (`/work` → `/:project`). No new schema fields. |
| `BaseLayout.astro` | New default description; OG alt/description no longer claim the stamp is the homepage |
| `astro.config.mjs` | Redirects table in §3 |
| `404.astro` | Point “start from the top” at the stack (`/`) — already does |

Frontmatter remains the single source of truth: `tagline`, `summary`, `horizon` (unused on the new home; keep the field), `figures`, `status`, `statusTone`, `liveUrl`, `repo`, `cta`, `stack`.

Do **not** add a `docsUrl` field. Live/docs actions are the existing `cta` and `liveUrl` (junction41.io, sovguard.io, npm). There is no first-party docs host to invent.

Copy rule, unchanged: ambition in future tense, facts in present tense. Every present-tense claim stays checkable.

## 7. Visual and motion

Keep the existing theme in `global.css`. No new palette, no new type, no animation library.

The flow diagram may use the existing `settle` animation on first paint, gated by `prefers-reduced-motion`. Stations do not need to be interactive.

Mobile: stations stack; panes already stack to one column; nav wraps.

## 8. Out of scope

- About, contact, services, Cal, log, `/why`
- Docs sidebar, search, blog
- New manifesto copy
- Diagram libraries, canvas, JS interactivity on the flow
- Restoring shareable stamp permalinks
- Redesigning `og.png` (leave the stamp card; only fix meta text so it does not lie about `/`)
- Email provider / changing the follow-the-build GitHub fallback
- New content collections

## 9. Verification

All of this runs in Docker, same as the rest of the repo (`docker compose run` / existing `web-dev` profile). Host has no `node`.

1. `astro check`
2. Production build (`docker compose` prod build)
3. Browser, desktop (~1280) and phone (~390):
   - `/` — kicker, headline, four-station flow with Verus rail, caption, four panes, Jailbox/Verus notes, no stamp, no essay
   - Each pane goes to the matching `/:project`
   - Nav four names work; wordmark returns home
4. Each project URL: brief, figures, live/cta as applicable, writeup, family links
5. `/fix137` — stamp computes in-browser, no network (witnesses stay off); `/` does not load the stamp script
6. Redirects: `/stack`, `/stamp`, `/work/brainbox` (and the other three)
7. `/about`, `/contact`, `/services` 404
8. Internal writeup links resolve to the new URLs

## 10. Implementation notes

- CSP already forbids `unsafe-inline`. Stamp script stays external + `is:inline` on the tag, same as today.
- Allowlist the four slugs so a stray MDX file cannot publish a page.
- Prefer moving archived stack/work code back into `src/` over rewriting it from memory.
- Do not commit unrelated dirty files in the worktree (OG experiments, witness notes) as part of this change.
