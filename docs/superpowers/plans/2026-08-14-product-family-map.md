# Product-Family Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn autobb.app into a five-page stack front door: flow diagram plus four panes on `/`, one URL per project, stamp only on `/fix137`.

**Architecture:** Static Astro 5. Home is kicker + headline + `FlowDiagram` + caption + restored `StackSection`. Four project pages share `ProjectPage` behind an allowlisted `[project].astro` route. Work MDX stays the source of truth. Stamp instrument is extracted from `StampHero` and mounted only on `/fix137`.

**Tech Stack:** Astro 5.6, Tailwind 4 (`@theme` tokens in `src/styles/global.css`: `--color-ground`, `--color-panel`, `--color-ink`, `--color-ink-dim`, `--color-gold`, `--color-rule`, `--font-display`, `--font-mono`), existing `public/fix137.js` + `public/hero-stamp.js`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-08-14-product-family-map-design.md`

## Global Constraints

- Ambition in future tense, facts in present tense. Every present-tense claim is checkable.
- No new manifesto, no about/contact/services/Cal, no diagram library, no `docsUrl` field, no `og.png` redesign.
- Do not rewrite project summaries except FIX-137 opener, CTA, and `/work/` → `/` links.
- CSP has no `unsafe-inline`. Stamp script stays external (`/hero-stamp.js`) with `is:inline` on the tag.
- Verification is Docker-only: `docker compose --profile dev run --rm web-dev npm run check` and `… npm run build`. No unit-test suite; `dist/` grep plus browser is the test cycle.
- Do not commit unrelated dirty files (`public/og.png`, `scripts/make-og.mjs`, `docs/witness-heights-on-hero.md`, leftover archive edits).
- Site deploys from `main`. Implement on `main` (repo convention; user asked to build this site here).

## File structure

| File | Responsibility |
|---|---|
| `astro.config.mjs` | Redirects |
| `src/layouts/BaseLayout.astro` | Default description + OG alt |
| `src/components/Nav.astro` | Wordmark + four project links |
| `src/components/FlowDiagram.astro` | Four stations + Verus rail |
| `src/pages/index.astro` | Kicker, headline, diagram, caption, panes |
| `src/components/StackSection.astro` | Four-pane window + Jailbox/Verus notes |
| `src/components/StampReadout.astro` | FIX-137 instrument (no thesis) |
| `src/components/ProjectPage.astro` | Brief + writeup + family links |
| `src/pages/[project].astro` | Allowlisted static paths |
| `src/content/work/*.mdx` | Internal links; FIX-137 opener/CTA |
| `src/content/config.ts` | Comment paths only |
| `public/hero-stamp.js` | Error URL; drop `/stamp` share |
| `archive/components/StampHero.astro` | Old hero, moved |
| `archive/components/StorySection.astro` | Old essay, moved |

---

### Task 1: Redirects, nav, and meta

**Files:**
- Modify: `astro.config.mjs`
- Modify: `src/layouts/BaseLayout.astro`
- Modify: `src/components/Nav.astro`

**Interfaces:**
- Consumes: none.
- Produces: Astro redirects table; `NAV_PROJECTS` shape `{ href, label }[]` used by Nav only; BaseLayout default description and OG alt strings.

- [ ] **Step 1: Confirm the old map is what we are replacing**

Run: `test ! -f src/pages/stack.astro && test ! -d src/pages/work && echo missing-as-expected`
Expected: `missing-as-expected`

- [ ] **Step 2: Add redirects**

In `astro.config.mjs`, add a `redirects` object to `defineConfig`:

```js
export default defineConfig({
  site: 'https://autobb.app',
  integrations: [mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
  server: {
    host: '0.0.0.0',
    port: 4321,
  },
  redirects: {
    '/stack': '/',
    '/stamp': '/fix137',
    '/work/brainbox': '/brainbox',
    '/work/junction41': '/junction41',
    '/work/sovguard': '/sovguard',
    '/work/fix137': '/fix137',
  },
});
```

- [ ] **Step 3: Update BaseLayout defaults**

Set the default `description` to:

`Four pieces, one system: a local-first personal AI, the exchange it hires through, the checkpoint between strangers, and a timestamp anyone can recompute.`

Set `og:image:alt` to:

`Builds by Auto — four pieces, one system. brainbox, Junction41, SovGuard, and FIX-137.`

Do not change `og.png`.

- [ ] **Step 4: Restore a real nav**

Replace `src/components/Nav.astro` with:

```astro
---
const here = Astro.url.pathname.replace(/\/$/, '') || '/';
const projects = [
  { href: '/brainbox', label: 'brainbox' },
  { href: '/junction41', label: 'Junction41' },
  { href: '/sovguard', label: 'SovGuard' },
  { href: '/fix137', label: 'FIX-137' },
];
---
<header class="sticky top-0 z-40 bg-[var(--color-ground)]/85 backdrop-blur border-b border-[var(--color-rule)]">
  <div class="max-w-[1100px] mx-auto px-6 py-4 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
    <a href="/" class="font-display text-xl tracking-tight">Builds by Auto</a>
    <nav class="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em]">
      {projects.map(p => (
        <a
          href={p.href}
          class:list={[
            'transition-colors',
            here === p.href ? 'text-[var(--color-gold)]' : 'text-[var(--color-ink-dim)] hover:text-[var(--color-gold)]',
          ]}
          aria-current={here === p.href ? 'page' : undefined}
        >
          {p.label}
        </a>
      ))}
    </nav>
  </div>
</header>
```

- [ ] **Step 5: Commit**

```bash
git add astro.config.mjs src/layouts/BaseLayout.astro src/components/Nav.astro
git commit -m "Add stack nav, SEO meta, and old-URL redirects"
```

---

### Task 2: Homepage — flow diagram, caption, four panes

**Files:**
- Create: `src/components/FlowDiagram.astro`
- Create: `src/components/StackSection.astro` (from `archive/components/StackSection.astro`, edited)
- Modify: `src/pages/index.astro`
- Move: `src/components/StorySection.astro` → `archive/components/StorySection.astro`

**Interfaces:**
- Consumes: `getCollection('work')` and existing frontmatter (`title`, `tagline`, `status`, `statusTone`, `figures`, `liveUrl`, `repo`).
- Produces: `FlowDiagram` (no props) — four stations + Verus rail. `StackSection` (no props) — panes linking to `/${id}`. Homepage does not import `StampHero` or `StorySection`.

- [ ] **Step 1: Create FlowDiagram.astro**

```astro
---
const stations = [
  { n: '01', name: 'brainbox', line: 'you talk to brainbox', local: true },
  { n: '02', name: 'Junction41', line: 'it hires through Junction41', local: false },
  { n: '03', name: 'SovGuard', line: 'SovGuard checks the strangers', local: false },
  { n: '04', name: 'FIX-137', line: 'FIX-137 names the moment', local: false },
];
---
<div>
  <ol class="grid grid-cols-1 md:grid-cols-4 gap-px bg-[var(--color-rule)] rounded-sm border border-[var(--color-rule)] overflow-hidden">
    {stations.map((s, i) => (
      <li class="bg-[var(--color-panel)] px-5 py-5 md:px-6 md:py-6">
        <p class="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--color-gold)]">{s.n}</p>
        <p class="mt-3 font-display text-xl md:text-2xl leading-snug">{s.line}</p>
        {i < stations.length - 1 && (
          <p class="md:hidden mt-4 font-mono text-[11px] text-[var(--color-ink-dim)]" aria-hidden="true">↓</p>
        )}
      </li>
    ))}
  </ol>

  <div class="mt-px grid grid-cols-1 md:grid-cols-4">
    <div class="hidden md:block"></div>
    <div class="md:col-span-3 border-t-2 border-[var(--color-gold)]/70 px-1 pt-3">
      <p class="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-gold)]">
        Verus · identity · payment · receipt
      </p>
    </div>
  </div>
</div>
```

Stations are not links.

- [ ] **Step 2: Restore StackSection without the old page header**

Copy `archive/components/StackSection.astro` to `src/components/StackSection.astro`, then:

1. Replace the `<header>…</header>` with:

```astro
<h2 class="sr-only">Four pieces</h2>
```

2. Change pane hrefs from `` `/work/${p.id}` `` to `` `/${p.id}` ``.

3. Change the pane affordance text from `read it in full` to `open`.

4. Delete the two closing `<p>` blocks under the dashed notes (the old closer). Caption now lives on the homepage.

5. Change the window wrapper from `mt-12` to no extra top margin (the section already has `py-16`). Keep `id="projects"`.

If `sr-only` is not defined in this Tailwind setup, use `class="sr-only"` anyway — Tailwind 4 includes it. If check complains, use:

```astro
<h2 class="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-gold)]">// four pieces</h2>
```

- [ ] **Step 3: Rewrite index.astro**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import FlowDiagram from '../components/FlowDiagram.astro';
import StackSection from '../components/StackSection.astro';
---
<BaseLayout
  title="Builds by Auto — a personal AI you own, and the economy it acts in"
  description="Four pieces, one system: a local-first personal AI, the exchange it hires through, the checkpoint between strangers, and a timestamp anyone can recompute."
>
  <section class="max-w-[1100px] mx-auto px-6 pt-16 pb-8 md:pt-24 md:pb-10">
    <p class="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--color-gold)]">// the stack</p>
    <h1 class="mt-5 font-display text-[2.1rem] md:text-[3.4rem] leading-[1.08] max-w-4xl">
      A personal AI you own, and the economy it acts in.
    </h1>

    <div class="mt-12 md:mt-16">
      <FlowDiagram />
    </div>

    <p class="mt-10 text-base md:text-[1.05rem] leading-relaxed max-w-2xl">
      brainbox stays on your machine. When a job is bigger than the house, it hires through
      Junction41. SovGuard checks every message between strangers; Jailbox bounds what a hired
      agent can touch. Verus carries identity and payment. FIX-137 names the moment so a receipt
      still means something later.
    </p>
  </section>

  <StackSection />
</BaseLayout>
```

- [ ] **Step 4: Archive StorySection**

```bash
git mv src/components/StorySection.astro archive/components/StorySection.astro
```

Leave `StampHero.astro` in `src/` until Task 3 extracts the readout (homepage must not import it after Step 3).

- [ ] **Step 5: Build and grep**

Run:

```bash
docker compose --profile dev run --rm web-dev npm run check
docker compose --profile dev run --rm web-dev npm run build
```

Then:

```bash
grep -c 'hero-stamp.js' dist/index.html
grep -c 'you talk to brainbox' dist/index.html
grep -c 'href="/brainbox"' dist/index.html
grep -c 'second brain' dist/index.html
```

Expected: `0`, `1`, `≥1`, `0`.

- [ ] **Step 6: Commit**

```bash
git add src/components/FlowDiagram.astro src/components/StackSection.astro src/pages/index.astro archive/components/StorySection.astro
git commit -m "Rebuild homepage as flow diagram plus four panes"
```

---

### Task 3: Project pages and stamp readout

**Files:**
- Create: `src/components/StampReadout.astro`
- Create: `src/components/ProjectPage.astro`
- Create: `src/pages/[project].astro`
- Move: `src/components/StampHero.astro` → `archive/components/StampHero.astro`
- Modify: `public/hero-stamp.js`

**Interfaces:**
- Consumes: work entry (`entry.id`, `entry.data.*`); `render(entry)` → `Content`.
- Produces: allowlist `['brainbox','junction41','sovguard','fix137']`. `ProjectPage` props: `{ entry, Content }`. `StampReadout` rendered iff `entry.id === 'fix137'`. Family order: `brainbox`, `junction41`, `sovguard`, `fix137`.

- [ ] **Step 1: Extract StampReadout**

Create `src/components/StampReadout.astro` from the instrument in `src/components/StampHero.astro` (the kicker, the bordered table, the stamp id, the one-line “computed in your browser…”). Do **not** include the homepage `h1` thesis or the long lead paragraph.

Keep ids `fix-display`, `fix-table`, `fix-id`, `fix-id-row` and `data-f` keys so `public/hero-stamp.js` still fills them.

At the bottom:

```astro
<script type="module" src="/hero-stamp.js" is:inline></script>
```

Wrap in `<section id="stamp" class="max-w-[760px] mx-auto px-6 pt-16 md:pt-20">`.

- [ ] **Step 2: Point hero-stamp.js at the new URL**

In `public/hero-stamp.js`:

- Change the catch fallback from `/work/fix137` to `/fix137`.
- Delete the `hero-share` block that points at `/stamp?t=`.

- [ ] **Step 3: Create ProjectPage.astro**

Adapt `archive/pages/work/[...slug].astro`. Differences required by the spec:

- Back link → `/` (`← the stack`)
- Optional stamp: `{entry.id === 'fix137' && <StampReadout />}` above the brief. If the stamp is shown, drop the extra `pt-16` on the article or on the readout so spacing does not double — readout has the top padding; article then uses `px-6 pb-16 md:pb-20` when stamp is present, `px-6 py-16 md:py-20` otherwise.
- Keep figures, `cta`, live URL, repo, stack chips.
- After `<Content />`, render **Next in the family**: the other three of `['brainbox','junction41','sovguard','fix137']`, each `title` + `tagline` linking to `/${id}`.
- Article footer: only `← the stack`. No contact.
- Keep the `prose-fix` global styles as they are in the archive file.

Load the other projects with `getCollection('work')` inside `ProjectPage.astro`.

- [ ] **Step 4: Create the allowlisted route**

`src/pages/[project].astro`:

```astro
---
import { getCollection, render } from 'astro:content';
import ProjectPage from '../components/ProjectPage.astro';

const allowed = new Set(['brainbox', 'junction41', 'sovguard', 'fix137']);

export async function getStaticPaths() {
  const allowed = new Set(['brainbox', 'junction41', 'sovguard', 'fix137']);
  const work = await getCollection('work');
  return work
    .filter(entry => allowed.has(entry.id))
    .map(entry => ({ params: { project: entry.id }, props: { entry } }));
}

const { entry } = Astro.props;
const { Content } = await render(entry);
---
<ProjectPage entry={entry} Content={Content} />
```

Do not put `const allowed` both outside and inside — only inside `getStaticPaths` plus a runtime guard is fine. Use this exact file (allowed only inside `getStaticPaths`):

```astro
---
import { getCollection, render } from 'astro:content';
import ProjectPage from '../components/ProjectPage.astro';

export async function getStaticPaths() {
  const allowed = new Set(['brainbox', 'junction41', 'sovguard', 'fix137']);
  const work = await getCollection('work');
  return work
    .filter(entry => allowed.has(entry.id))
    .map(entry => ({ params: { project: entry.id }, props: { entry } }));
}

const { entry } = Astro.props;
const { Content } = await render(entry);
---
<ProjectPage entry={entry} Content={Content} />
```

- [ ] **Step 5: Archive StampHero**

```bash
git mv src/components/StampHero.astro archive/components/StampHero.astro
```

Confirm nothing in `src/` imports it.

- [ ] **Step 6: Build and grep**

```bash
docker compose --profile dev run --rm web-dev npm run check
docker compose --profile dev run --rm web-dev npm run build
```

```bash
test -f dist/brainbox/index.html && test -f dist/junction41/index.html && test -f dist/sovguard/index.html && test -f dist/fix137/index.html && echo pages-ok
grep -c 'hero-stamp.js' dist/fix137/index.html
grep -c 'hero-stamp.js' dist/index.html
grep -c 'hero-stamp.js' dist/brainbox/index.html
grep -c 'get in touch' dist/brainbox/index.html
```

Expected: `pages-ok`, `1`, `0`, `0`, `0`.

- [ ] **Step 7: Commit**

```bash
git add src/components/StampReadout.astro src/components/ProjectPage.astro src/pages/[project].astro public/hero-stamp.js archive/components/StampHero.astro
git commit -m "Add per-project pages and move the stamp onto /fix137"
```

---

### Task 4: MDX links, FIX-137 opener, comments

**Files:**
- Modify: `src/content/work/brainbox.mdx`
- Modify: `src/content/work/junction41.mdx`
- Modify: `src/content/work/sovguard.mdx`
- Modify: `src/content/work/fix137.mdx`
- Modify: `src/content/config.ts`

**Interfaces:**
- Consumes: new first-class URLs.
- Produces: no `/work/` links in `src/`; FIX-137 has no `cta`; opener refers to the stamp on this page.

- [ ] **Step 1: Retarget internal links**

Replace every `/work/brainbox`, `/work/junction41`, `/work/sovguard`, `/work/fix137` in `src/content/work/*.mdx` with `/brainbox`, `/junction41`, `/sovguard`, `/fix137`.

- [ ] **Step 2: FIX-137 frontmatter and opener**

Remove the `cta` line from `src/content/work/fix137.mdx`.

Replace the first section:

```md
## You already ran it

The stamp at the top of this page was computed in your browser, for the instant you arrived, from this file. No network call, no dependency, no server. That is the entire claim: **anyone, anywhere, at any later date, recomputes the identical name.**
```

- [ ] **Step 3: Update config comments**

In `src/content/config.ts`, change the field-map comment to:

```
 *   tagline  → four-pane window
 *   summary  → project-page brief
 *   body     → /<project> writeup
```

Change the tagline JSDoc from `/building` to `four-pane window`. Change the `featured` JSDoc to say it is unused on the new home (keep the field). Change the `cta` JSDoc from “case study” to “project page”.

- [ ] **Step 4: Build and grep**

```bash
docker compose --profile dev run --rm web-dev npm run build
grep -R '/work/' dist --include='*.html' || true
grep -c 'top of this page' dist/fix137/index.html
grep -c 'Stamp this moment' dist/fix137/index.html
```

Expected: no `/work/` hrefs in `dist` HTML (redirects in Astro config do not appear as page links). `1` for the opener. `0` for the old CTA.

- [ ] **Step 5: Commit**

```bash
git add src/content/work/*.mdx src/content/config.ts
git commit -m "Point writeups at first-class project URLs"
```

---

### Task 5: Browser and redirect verification

**Files:** none, unless a bug is found.

**Interfaces:** none.

- [ ] **Step 1: Serve the production build**

If `web` is not running against this build:

```bash
docker compose up -d --build web
```

Site is `http://127.0.0.1:3060`. Dev server, if needed, is `docker compose --profile dev up -d web-dev` on `http://127.0.0.1:4321`.

- [ ] **Step 2: Curl redirects and 404s**

```bash
curl -sI http://127.0.0.1:3060/stack | grep -i location
curl -sI http://127.0.0.1:3060/stamp | grep -i location
curl -sI http://127.0.0.1:3060/work/brainbox | grep -i location
curl -sI http://127.0.0.1:3060/work/junction41 | grep -i location
curl -sI http://127.0.0.1:3060/work/sovguard | grep -i location
curl -sI http://127.0.0.1:3060/work/fix137 | grep -i location
curl -sI http://127.0.0.1:3060/about | head -n 1
curl -sI http://127.0.0.1:3060/contact | head -n 1
curl -sI http://127.0.0.1:3060/services | head -n 1
```

Expected locations: `/`, `/fix137`, `/brainbox`, `/junction41`, `/sovguard`, `/fix137`. About/contact/services: `404`.

- [ ] **Step 3: Browser, desktop ~1280 and phone ~390**

On `/`: kicker, headline, four-station flow, Verus rail under stations 2–4, caption, four panes, Jailbox/Verus notes. No stamp. No essay. Each pane goes to the matching `/:project`. Nav four names work; wordmark returns home.

On each project URL: brief, figures, live/cta as applicable, writeup, family links.

On `/fix137`: stamp computes in-browser (values replace “computing the sky…”), no network. `/` does not load `hero-stamp.js`.

- [ ] **Step 4: Fix anything Step 3 finds, then re-verify and commit if needed**

---

## Self-review (plan vs spec)

| Spec section | Task |
|---|---|
| §2 decisions / §3 site map | 1, 2, 3 |
| §3 redirects | 1, 5 |
| §3 not-restored 404s | 5 |
| §4 homepage | 2 |
| §4 StackSection header stripped | 2 |
| §5 project pages + family links | 3 |
| §5 stamp only on `/fix137` | 3 |
| §5 FIX-137 CTA + opener | 4 |
| §5 MDX `/work/` links | 4 |
| §6 archive StampHero / StorySection | 2, 3 |
| §6 config comments | 4 |
| §6 BaseLayout / OG alt | 1 |
| §7 visual system unchanged | 2 (tokens only) |
| §8 out of scope | no tasks add those things |
| §9 verification | 2, 3, 4, 5 |
