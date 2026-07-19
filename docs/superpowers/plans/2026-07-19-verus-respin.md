# autobb.app Verus Respin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Verus liaison section to autobb.app, rewrite the About section honestly, and update the Hero subtitle and SEO meta.

**Architecture:** Static Astro 5 one-page site. One new component (`VerusSection.astro`) slots into the existing homepage between Services and Work; three existing files get copy edits. No new dependencies, no styling-system changes.

**Tech Stack:** Astro 5.6, Tailwind 4 (CSS-variable design tokens: `--color-bg`, `--color-ink`, `--color-ink-muted`, `--color-rule`, `--color-accent`), fonts already loaded.

**Spec:** `docs/superpowers/specs/2026-07-19-verus-respin-design.md`

## Global Constraints

- **Honesty rules (from spec, apply to ALL copy):** no claims of running PBaaS chains; no claims of having onboarded teams to Verus; no tenure claims ("a decade of…"); never name client/community projects (e.g. NATI) in Verus copy. Verus copy is capability language ("I can…", "hired to…"), never trophy language ("I have done X for Y").
- **Verification commands:** `npm run check` (astro check, expect 0 errors) and `npm run build` (expect "Complete!" and `dist/index.html` written). There is no unit-test suite; these plus grep of `dist/index.html` are the test cycle.
- **Design language:** every section uses `max-w-[1100px] mx-auto px-6 py-20 scroll-mt-20`, a `// kicker` line in `font-mono text-sm text-[var(--color-ink-muted)]`, and a `font-display text-3xl md:text-4xl` heading. Match it exactly.
- **Git identity:** this machine has no global git identity; commit with `git -c user.name="Auto" -c user.email="hello@autobb.app" commit …`.
- All work happens on branch `main` (repo convention; site deploys from tagged builds, not on push).

---

### Task 1: VerusSection component, wired into homepage and nav

**Files:**
- Create: `src/components/VerusSection.astro`
- Modify: `src/pages/index.astro` (import + render between `<ServicesSection />` and `<WorkSection />`)
- Modify: `src/components/Nav.astro:2-7` (add Verus link to the `links` array)

**Interfaces:**
- Consumes: existing CSS variables and layout classes only; no props.
- Produces: `<section id="verus">` on the homepage; nav anchor `/#verus`. No later task depends on this code.

- [ ] **Step 1: Establish the failing check**

Run: `grep -c 'id="verus"' dist/index.html`
Expected: `0` (exit code 1) — the section does not exist in the last build. (If `dist/` is missing, run `npm run build` first.)

- [ ] **Step 2: Create the component**

Create `src/components/VerusSection.astro` with exactly:

```astro
---
const modes = [
  {
    name: 'Advisory',
    description: 'I sit with your team and map your product onto Verus primitives — VerusID, currency definitions, basket currencies, the Ethereum bridge. Workshops, architecture reviews, and straight answers about what belongs on-chain.',
  },
  {
    name: 'Build',
    description: 'Hired end-to-end: defining and launching currencies and baskets, bridging ERC20 tokens — including reshaping a token supply minted against Ethereum’s 256-bit amounts to fit Verus’s 64-bit ones — RPC integrations, and VerusID flows.',
  },
];
---
<section id="verus" class="max-w-[1100px] mx-auto px-6 py-20 scroll-mt-20">
  <header class="mb-12">
    <p class="font-mono text-sm text-[var(--color-ink-muted)]">// verus liaison</p>
    <h2 class="font-display text-3xl md:text-4xl mt-2">I can walk your team into Verus.</h2>
  </header>
  <p class="text-base leading-relaxed max-w-2xl">
    Verus is a protocol where currencies, baskets, and identities are chain-level primitives — not contracts. That changes what&rsquo;s possible and what&rsquo;s safe, and most teams need a guide to see what it changes for them.
  </p>
  <div class="mt-12 grid md:grid-cols-2 gap-8">
    {modes.map(m => (
      <article class="border-t border-[var(--color-rule)] pt-8">
        <h3 class="text-2xl">{m.name}</h3>
        <p class="mt-4 text-base leading-relaxed">{m.description}</p>
      </article>
    ))}
  </div>
  <div class="mt-12 flex flex-wrap items-center gap-6">
    <p class="text-base text-[var(--color-ink-muted)] max-w-md">Scopes in this space vary too much for a price list — tell me what you&rsquo;re trying to do.</p>
    <a href="/#contact" class="bg-[var(--color-ink)] text-[var(--color-bg)] px-6 py-3 rounded-sm hover:bg-[var(--color-accent)] transition-colors">Start the conversation</a>
  </div>
</section>
```

- [ ] **Step 3: Wire into the homepage**

In `src/pages/index.astro`, add the import after the ServicesSection import and render it between Services and Work:

```astro
import ServicesSection from '../components/ServicesSection.astro';
import VerusSection from '../components/VerusSection.astro';
```

```astro
  <ServicesSection />
  <VerusSection />
  <WorkSection />
```

- [ ] **Step 4: Add the nav link**

In `src/components/Nav.astro`, change the `links` array to:

```astro
const links = [
  { href: '/#services', label: 'Services' },
  { href: '/#verus', label: 'Verus' },
  { href: '/#work', label: 'Work' },
  { href: '/#about', label: 'About' },
  { href: '/#contact', label: 'Contact' },
];
```

(Both desktop and mobile menus render from this array — no other nav edit needed.)

- [ ] **Step 5: Verify**

Run: `npm run check && npm run build`
Expected: 0 errors, build completes.

Run: `grep -c 'id="verus"' dist/index.html && grep -c '/#verus' dist/index.html`
Expected: `1` for the section; `2` for the nav links (desktop + mobile menu).

- [ ] **Step 6: Commit**

```bash
git add src/components/VerusSection.astro src/pages/index.astro src/components/Nav.astro
git -c user.name="Auto" -c user.email="hello@autobb.app" commit -m "Add Verus liaison section with advisory/build modes"
```

---

### Task 2: About section rewrite

**Files:**
- Modify: `src/components/AboutSection.astro` (replace the three `<p>` elements in the prose column; keep frontmatter, layout, and the "Recent" aside exactly as they are)

**Interfaces:**
- Consumes: nothing from other tasks.
- Produces: nothing other tasks rely on.

- [ ] **Step 1: Replace the prose**

In `src/components/AboutSection.astro`, replace the three paragraphs inside `<div class="space-y-4 text-base leading-relaxed max-w-2xl">` (currently lines 14–16) with exactly:

```astro
      <p>I&rsquo;m Auto. I build websites and the back-office automation that keeps a business running underneath them, working directly with the people who own the problem.</p>
      <p>Off the clock I run my own stack: staking on Verus, an Ethereum node, a set of Verus RPC connections, and trading bots that live on Verus DeFi. Running my own infrastructure is how I find out what actually holds up — before it ever touches a client&rsquo;s project.</p>
      <p>If you&rsquo;re wondering whether I can build your thing, ask. You&rsquo;ll get a real answer.</p>
```

Also update the heading on line 10 from `A senior engineer who ships.` to:

```astro
    <h2 class="font-display text-3xl md:text-4xl mt-2">The person behind the builds.</h2>
```

Do NOT touch the `shipped` array, the aside, or the section wrapper.

- [ ] **Step 2: Verify removed claims are gone**

Run: `grep -nE "decade|picky|agency layer|senior engineer" src/components/AboutSection.astro`
Expected: no matches (exit code 1).

- [ ] **Step 3: Build check**

Run: `npm run check && npm run build`
Expected: 0 errors, build completes.

- [ ] **Step 4: Commit**

```bash
git add src/components/AboutSection.astro
git -c user.name="Auto" -c user.email="hello@autobb.app" commit -m "Rewrite About section in honest first-person voice"
```

---

### Task 3: Hero subtitle

**Files:**
- Modify: `src/components/Hero.astro:8-10` (subtitle paragraph only — headline and the three pills stay)

**Interfaces:** none consumed or produced.

- [ ] **Step 1: Replace the subtitle**

In `src/components/Hero.astro`, replace the `<p class="mt-8 …">` element with exactly:

```astro
  <p class="mt-8 text-lg md:text-xl text-[var(--color-ink-muted)] max-w-2xl leading-relaxed">
    Custom websites, business automation, and AI integrations — and a guide into the Verus ecosystem for teams that want on-chain done right.
  </p>
```

- [ ] **Step 2: Verify**

Run: `npm run check && npm run build && grep -c 'guide into the Verus ecosystem' dist/index.html`
Expected: 0 errors; grep prints `1`.

- [ ] **Step 3: Commit**

```bash
git add src/components/Hero.astro
git -c user.name="Auto" -c user.email="hello@autobb.app" commit -m "Mention Verus guidance in hero subtitle"
```

---

### Task 4: SEO title and description

**Files:**
- Modify: `src/pages/index.astro:10-11` (the `title` and `description` props on `<BaseLayout>`)

**Interfaces:** none consumed or produced.

- [ ] **Step 1: Update the meta props**

In `src/pages/index.astro`, replace the two props with exactly:

```astro
<BaseLayout
  title="Builds by Auto — Websites, automation, and Verus integration"
  description="I build the website, automate everything around it, and guide teams into the Verus ecosystem. Custom websites, business automation, AI integrations, and Verus liaison work by one engineer."
>
```

- [ ] **Step 2: Verify**

Run: `npm run check && npm run build && grep -c 'Verus integration' dist/index.html`
Expected: 0 errors; grep prints at least `1` (title tag; OG tags may add more).

- [ ] **Step 3: Commit**

```bash
git add src/pages/index.astro
git -c user.name="Auto" -c user.email="hello@autobb.app" commit -m "Update page title and description to include Verus"
```

---

### Task 5: Full verification pass

**Files:** none modified.

- [ ] **Step 1: Clean build**

Run: `npm run check && npm run build`
Expected: 0 errors, 0 warnings from check; build completes.

- [ ] **Step 2: Honesty sweep of built output**

Run: `grep -inE "PBaaS|NATI|onboard|decade" dist/index.html`
Expected: no matches (exit code 1) — confirms none of the spec's forbidden claims leaked into the shipped page.

- [ ] **Step 3: Visual pass**

Run: `npm run preview` and open the site. Check at mobile (~375px) and desktop widths:
- Nav order reads Services / Verus / Work / About / Contact; the Verus link scrolls to the section (desktop and the mobile hamburger menu).
- Verus section renders between Services and Work; Advisory/Build sit side by side on desktop, stacked on mobile.
- "Start the conversation" button scrolls to Contact.
- About shows the new copy; Hero shows the new subtitle.

Stop the preview server when done.
