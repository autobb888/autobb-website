# autobb.app Verus Respin — Design

**Date:** 2026-07-19
**Status:** Approved approach A (targeted respin)

## Goal

Respin autobb.app so it advertises Auto as a **Verus liaison** — hireable to help
teams understand the Verus protocol and to build Verus integrations end-to-end —
and make the site more personal and honest. Keep the existing structure and
design system; the site's bones are good.

## Guiding principle: hint, don't boast

Auto has real Verus experience (basket launches, currency definitions, ERC20
bridging including reshaping token supply to fit Verus's 64-bit amounts vs
Ethereum's 256-bit, live trading bots on Verus DeFi, staking, an Ethereum node,
multiple Verus RPC connections). The site must **not** list these as personal
trophies. Instead, all Verus copy is written in fluent capability language —
specific enough that anyone who knows Verus can tell it comes from experience.

Hard honesty constraints:

- No claims of running PBaaS chains (no experience there yet).
- No claims of having onboarded teams to Verus (none yet).
- No "decade of experience" or similar tenure claims.
- No naming of client/community projects (e.g. NATI) in Verus copy.

## Changes

### 1. New Verus section

New component `src/components/VerusSection.astro`, rendered on the homepage
**between Services and Work** (`index.astro`). Section `id="verus"`, with
`scroll-mt-20` like siblings. Add a "Verus" link to `Nav.astro` between
Services and Work links.

Content structure (matching the visual language of existing sections —
`// kicker`, display heading, prose, two-column split):

- Kicker: `// verus liaison`
- Heading: "I can walk your team into Verus."
- Intro paragraph: Verus is a protocol where currencies, baskets, and
  identities are chain-level primitives rather than contracts — and most teams
  need a guide to see what that changes for their product.
- Two engagement modes, side by side, no prices:
  - **Advisory** — sit with your team and map your product onto Verus
    primitives: VerusID, currency definitions, basket currencies, the Ethereum
    bridge. Workshops and architecture reviews.
  - **Build** — hired end-to-end: defining and launching currencies and
    baskets, bridging ERC20 tokens (including reshaping token supply to fit
    Verus's 64-bit amounts vs Ethereum's 256-bit), RPC integrations, VerusID
    flows.
- Closing line + CTA to `/#contact`: "Scopes in this space vary too much for a
  price list — tell me what you're trying to do."

### 2. About section: full rewrite

`src/components/AboutSection.astro` — same layout (prose column + "Recent"
aside listing Junction41 and Sovguard), **all-new prose**. Plain first person,
no posturing. Content direction:

- What Auto actually does day to day: builds websites and back-office
  automation for clients, and runs their own stack — staking on Verus, an
  Ethereum node, multiple Verus RPC connections, trading bots live on
  Verus DeFi.
- Shipped work stays in the aside (Junction41, Sovguard) unchanged.
- Remove: "a decade across web, distributed systems, and DevOps",
  "I'm picky about projects", "no agency layer" tone.
- Close with a straight line, e.g.: "If you're wondering whether I can build
  your thing, ask. You'll get a real answer."

### 3. Hero: subtitle only

`src/components/Hero.astro` — headline and the three pills stay. Subtitle
becomes:

> Custom websites, business automation, and AI integrations — and a guide into
> the Verus ecosystem for teams that want on-chain done right.

### 4. SEO / meta

`src/pages/index.astro` — update `title` and `description` to include Verus,
e.g.:

- Title: "Builds by Auto — Websites, automation, and Verus integration"
- Description mentions Verus liaison/integration alongside websites and
  automation so Verus-related searches can find the site.

## Out of scope

- No dedicated `/verus` page (possible follow-up once there's a public Verus
  build or onboard to point at).
- No changes to Services cards, Work section/content, Contact, styling system,
  or deployment.

## Testing / verification

- `npm run build` passes.
- Visual pass in the browser: new section renders correctly at mobile and
  desktop widths, nav link scrolls to it, CTA reaches Contact.
- Copy check against the honesty constraints above.
