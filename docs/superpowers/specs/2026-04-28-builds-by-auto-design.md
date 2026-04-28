# Builds by Auto — Design Spec

**Date:** 2026-04-28
**Status:** Approved
**Domain:** autobb.app (root)
**Working title:** Builds by Auto

## 1. Purpose & Audience

A personal-brand consultancy site for Auto, advertising two related service offerings: custom website development and business automation (including AI integrations). The site exists to convert visitors into booked discovery calls.

**Primary audience (target):** Mid-size businesses with messy operations — teams drowning in spreadsheets, manual workflows, or disconnected tools. Project budgets $5k–$25k+. Longer sales cycle, higher trust required.

**Secondary audience (current revenue):** Local small businesses needing websites or light automation. Project budgets $500–$3k. Shorter cycle, lower trust required.

**Conversion strategy:** Site copy and structure prioritize the primary audience (automation/ops language, depth case studies). Secondary audience self-selects via a clear "Custom Websites" service tier without feeling out of place.

## 2. Voice & Positioning

**Voice:** First-person ("I build...", "I'll automate..."). Plain, confident, technical when it earns trust, conversational when it shouldn't be.

**Tagline (v1, placeholder for copy pass):** *"I build the website. Then I automate everything around it."*

**Anti-patterns to avoid in copy:**
- Generic agency-speak ("passionate about delivering solutions")
- Fake-agency "we" voice
- Empty buzzwords (synergy, leverage, holistic)
- Pricing calculators or package pickers (kills B-tier conversions)

## 3. Site Structure

**Three pages total.** Single long-scroll homepage as the pitch; dedicated case study pages for depth.

```
/                       Homepage — long scroll
                        Sections: Hero → Services → Selected Work → About → Contact/CTA
                        (Sections are anchor-linked from a sticky nav)

/work/junction41        Junction41 case study (full depth)
/work/sovguard          Sovguard case study (full depth)
```

Rationale: single-page is the convention for senior solo consultants and converts as well or better than multi-page for personal-brand sites. Case studies get their own pages because they're long-form and shareable as standalone URLs.

### Homepage sections

| Section | Purpose | Approx. content |
|---|---|---|
| Hero | Tagline + 1 sub + primary CTA | Headline, subhead, "Book a call" button |
| Services | Three service tracks, scope, investment ranges | 3 cards/blocks |
| Selected Work | Two case study previews → click through to /work/[slug] | 2 cards with hero image + 1-line summary |
| About | Who Auto is, how I work, what I've shipped | Short bio + bullets |
| Contact | Cal.com embed + email fallback | Embed + 1 paragraph above it |

### Service tracks (no fixed prices on page; ranges only)

| Track | Description | Typical investment |
|---|---|---|
| Custom Websites | Marketing sites, e-commerce, web apps. SEO + analytics included. | $1k–$10k |
| Business Automation | Internal tools, workflow automation, integrations between systems your team is doing by hand. | $5k–$25k+ |
| AI Integrations | Custom agents, RAG over your docs, automation pipelines with LLMs. | $5k–$30k+ |

## 4. Visual Direction

- **Type:** Serif display (Fraunces or similar) for headers; geometric sans (Inter or Geist) for body; mono (JetBrains Mono) for tags and code accents.
- **Palette:** Off-white background (#FAFAF7), near-black ink (#1A1A1A), one accent color (electric blue or warm orange — to be picked during build), muted gray for secondary text.
- **No:** gradients, glassmorphism, dark mode toggle, animation libraries, fake terminal windows, matrix/hacker aesthetics.
- **Layout:** Generous whitespace. Prose max-width ~720px; hero/grids ~1100px. Section dividers are thin rules, not colored bands.
- **Builder hints (subtle):** mono-font tags on case studies (`TypeScript`, `Postgres`, `Cloudflare`), restrained technical details. Looks like a senior engineer's site, not a SaaS template.

## 5. Tech Stack

| Layer | Choice | Rationale |
|---|---|---|
| Framework | Astro 5+ (pin exact version in package.json) | MPA-by-default, ships ~zero JS, MDX for case studies, built for content sites |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` (pin exact version) | Fast utility-first; no design-system overhead needed at this scale |
| Components | Plain Astro components | One or two interactive islands max (mobile nav) |
| Content | MDX files in repo | No CMS — owner is a developer; faster than Sanity/Contentful |
| Calendar | Cal.com cloud free tier | Embed on Contact section, lazy-loaded (intersection observer or `loading="lazy"` on iframe) to protect Lighthouse scores. Self-host later if volume justifies the Postgres+Next.js stack |
| Form fallback | `mailto:` link | Defer serverless endpoint to v1.1 if spam becomes an issue |
| Analytics | Deferred to v1.1 | Plausible self-hosted or Umami container can be added later |

## 6. Build & Deployment (Docker-only)

**Hard requirement:** All build, run, and test happens inside Docker. The host runs no `node`/`npm`.

### .dockerignore

`node_modules/`, `dist/`, `.git/`, `.env*` excluded from build context.

### Multi-stage Dockerfile

```
Stage 1 (builder):  node:22-alpine
                    WORKDIR /app
                    COPY package*.json
                    RUN npm ci
                    COPY .
                    RUN npm run build  →  /app/dist

Stage 2 (runtime):  nginx:alpine
                    COPY --from=builder /app/dist  /usr/share/nginx/html
                    EXPOSE 80
```

### docker-compose.yml services

| Service | Profile | Purpose | Port |
|---|---|---|---|
| `web` | default (prod) | Production: built static + nginx | `127.0.0.1:3060:80` |
| `web-dev` | `dev` | Development: `astro dev` with hot reload, mounts `./` as volume | `127.0.0.1:4321:4321` |

No automated test suite in v1 (see YAGNI). Type-checking via `docker compose run --rm web-dev npm run check` (Astro's built-in `astro check`) is the only programmatic verification.

### Hosting on bb server

- **Repo location:** `/home/bigbox/code/buildsbyautowebsite/`
- **Docker data:** auto (uses existing `/home/bigbox/code/docker` data-root)
- **Tunnel:** add ingress entry to existing `autobb-tunnel` (`/home/bigbox/.cloudflared/config.yml`) routing root `autobb.app` → `http://localhost:3060`. Existing yard/wiki/charts subdomains untouched. **Ordering constraint:** the catch-all `service: http_status:404` MUST remain the last entry in the ingress list — insert the new `autobb.app` rule above it, or the catch-all swallows everything.
- **TLS:** handled by Cloudflare via the tunnel — nothing to configure locally.
- **Deploy loop (v1):** `git pull && docker compose up -d --build` on bb. CI/webhook deferred.

### Port allocation

- `3060` — buildsbyautowebsite prod (new, available)
- Existing tunnel ports for reference: `3050` (yard), `5175` (wiki), `8088` (charts)

## 7. Content Plan

Original copy required (drafted during implementation, owner edits/approves before launch):

| Section | Word count | Notes |
|---|---|---|
| Home hero | ~80 | Headline + sub + 3 signal bullets |
| Services | ~120 each × 3 = ~360 | Three track descriptions |
| Junction41 case study | ~300 | Problem / what I built / stack / outcome + 1 hero image |
| Sovguard case study | ~300 | Same shape + 1 hero image |
| About | ~150 | Bio, 3–5 "shipped" bullets, 1 "how I work" paragraph |
| Contact | ~50 | Short paragraph above Cal.com embed |
| **Total** | **~1,500 words** | |

Tagline alternates (5–10 options) generated during the copy pass for owner selection.

## 8. Out of Scope (YAGNI)

Explicitly NOT building in v1. May reconsider after launch if real demand emerges:

- Blog / writing section (empty blog hurts more than no blog)
- CMS / admin panel
- Client portal or login
- Dark mode toggle
- Animation library (Framer Motion etc.) — CSS transitions only
- Newsletter signup
- Testimonials section (clean start — add when real testimonials exist)
- Pricing calculator / package picker
- Self-hosted Cal.com (cloud free tier covers v1)
- Self-hosted analytics (defer to v1.1)
- CI/CD webhook deploy (manual `git pull && compose up` is fine for v1)
- Contact form backend / serverless endpoint (mailto suffices)
- SEO blog content / pillar pages
- Automated test suite (no unit/integration tests in v1; verification is manual per Success Criteria)

## 9. Build Sequence

Rough order (detailed plan generated in writing-plans phase):

1. Scaffold Astro + Tailwind + base layout, nav, footer
2. Homepage hero + signals + primary CTA wiring
3. Services section (three tracks)
4. About section
5. Contact section + Cal.com embed
6. Selected Work section (preview cards)
7. `/work/junction41` full case study page
8. `/work/sovguard` full case study page
9. Visual polish pass (type, spacing, accent color choice)
10. Multi-stage Dockerfile + docker-compose with dev/prod profiles
11. nginx config tuning (gzip, cache headers, SPA fallback not needed)
12. Add ingress entry to autobb-tunnel config; reload tunnel; smoke-test live `autobb.app`
13. Final copy edit pass with owner

Estimated 2–4 focused days, dominated by case study writing.

## 10. Success Criteria

- `autobb.app` (root) loads the homepage over HTTPS via Cloudflare tunnel
- All three pages (home + 2 case studies) render correctly on desktop and mobile
- Cal.com embed loads and accepts a test booking
- Lighthouse scores ≥ 95 on Performance, Accessibility, Best Practices, SEO
- Total page weight < 500KB on the homepage (no heavy JS bundles)
- Build completes inside Docker with no host `node`/`npm` invocation
- Existing autobb subdomains (yard, wiki, charts) continue working unchanged
