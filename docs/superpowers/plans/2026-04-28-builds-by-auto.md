# Builds by Auto Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `autobb.app` — a single long-scroll personal-brand consultancy homepage plus two case study pages — built entirely inside Docker and served behind the existing `autobb-tunnel` Cloudflare tunnel on the `bb` server.

**Architecture:** Astro 5 static site (zero JS by default) with Tailwind v4 and MDX content collections for case studies. Multi-stage Dockerfile: builder stage runs `astro build`; runtime stage is `nginx:alpine` serving `/dist`. `docker-compose.yml` exposes a `dev` profile (`astro dev` with hot reload) and a default prod service bound to `127.0.0.1:3060`. A new ingress entry in `~/.cloudflared/config.yml` routes the root domain to the prod container, leaving existing yard/wiki/charts subdomains untouched.

**Tech Stack:** Astro 5, Tailwind CSS v4 (`@tailwindcss/vite`), MDX, TypeScript, nginx:alpine, Docker, Cloudflare Tunnel, Cal.com cloud (free tier), `@fontsource` for self-hosted fonts.

**Spec:** `docs/superpowers/specs/2026-04-28-builds-by-auto-design.md`

---

## File Structure

```
/home/bigbox/code/buildsbyautowebsite/
├── .dockerignore                    # Exclude node_modules, dist, .git, .env*, docs
├── .gitignore                       # node_modules, dist, .astro, .env*
├── Dockerfile                       # Multi-stage: builder → nginx runtime
├── Dockerfile.dev                   # Single stage: node:22-alpine for `astro dev`
├── docker-compose.yml               # `web` (prod) + `web-dev` (profile: dev)
├── astro.config.mjs                 # Astro config: integrations (mdx), vite plugin (tailwind)
├── tsconfig.json                    # Extends astro/tsconfigs/strict
├── package.json                     # Pinned versions
├── nginx.conf                       # gzip, cache headers, security headers
├── public/
│   ├── favicon.svg                  # Placeholder, replace later
│   └── og-default.png               # Open Graph fallback (defer to polish)
├── src/
│   ├── styles/
│   │   └── global.css               # @import "tailwindcss"; font imports; theme tokens
│   ├── layouts/
│   │   └── BaseLayout.astro         # <html>, <head>, slot for content, nav, footer
│   ├── components/
│   │   ├── Nav.astro                # Sticky nav, anchor links to homepage sections
│   │   ├── MobileMenu.astro         # Client island (only interactive component on home)
│   │   ├── Footer.astro
│   │   ├── Hero.astro               # Homepage hero
│   │   ├── ServicesSection.astro    # Three service tracks
│   │   ├── ServiceCard.astro
│   │   ├── WorkSection.astro        # Two preview cards
│   │   ├── WorkCard.astro
│   │   ├── AboutSection.astro
│   │   ├── ContactSection.astro     # Wraps CalEmbed
│   │   └── CalEmbed.astro           # Lazy iframe (intersection observer)
│   ├── content/
│   │   ├── config.ts                # Zod schema for `work` collection
│   │   └── work/
│   │       ├── junction41.mdx       # Case study content + frontmatter
│   │       └── sovguard.mdx
│   └── pages/
│       ├── index.astro              # Homepage — composes all sections
│       └── work/
│           └── [...slug].astro      # Dynamic case study page
└── docs/
    └── superpowers/
        ├── specs/2026-04-28-builds-by-auto-design.md
        └── plans/2026-04-28-builds-by-auto.md
```

**External file (host, outside repo):** `/home/bigbox/.cloudflared/config.yml` — append a new ingress rule above the catch-all.

---

## Verification Strategy

The spec specifies **no automated test suite in v1**. Each task ends with one or more of these verifications:

- **Type check:** `docker compose run --rm web-dev npm run check` (runs `astro check`)
- **Build:** `docker compose run --rm web-dev npm run build` (runs `astro build`)
- **Dev smoke test:** `docker compose --profile dev up -d web-dev` then `curl -sI http://127.0.0.1:4321/` (expect HTTP 200)
- **Visual smoke test:** open `http://<bb-ip>:4321` in a browser from another machine on the LAN (bb is headless)
- **Prod smoke test:** `docker compose up -d --build web` then `curl -sI http://127.0.0.1:3060/`
- **Live smoke test (final task only):** `curl -sI https://autobb.app/` from anywhere

Skip steps that don't apply for a given task (e.g. don't rebuild prod after a content edit if dev is already validating).

---

## Chunk 1: Project foundation & dev container

### Task 1: Initialize package.json with pinned dependencies

**Files:**
- Create: `package.json`

- [ ] **Step 1: Write package.json**

```json
{
  "name": "buildsbyautowebsite",
  "type": "module",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "astro dev --host 0.0.0.0",
    "build": "astro build",
    "preview": "astro preview --host 0.0.0.0",
    "check": "astro check",
    "astro": "astro"
  },
  "dependencies": {
    "astro": "5.6.1",
    "@astrojs/check": "0.9.4",
    "@astrojs/mdx": "4.2.1",
    "@astrojs/rss": "4.0.11",
    "@fontsource/fraunces": "5.1.1",
    "@fontsource/inter": "5.1.1",
    "@fontsource/jetbrains-mono": "5.1.1",
    "@tailwindcss/vite": "4.0.14",
    "tailwindcss": "4.0.14",
    "typescript": "5.7.3"
  }
}
```

- [ ] **Step 2: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add package.json
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add package.json with pinned Astro 5 + Tailwind v4 deps"
```

### Task 2: Create Astro config and TypeScript config

**Files:**
- Create: `astro.config.mjs`
- Create: `tsconfig.json`

- [ ] **Step 1: Write astro.config.mjs**

```js
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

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
});
```

- [ ] **Step 2: Write tsconfig.json**

```json
{
  "extends": "astro/tsconfigs/strict",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"]
}
```

- [ ] **Step 3: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add astro.config.mjs tsconfig.json
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add Astro and TypeScript config"
```

### Task 3: Create .gitignore and .dockerignore

**Files:**
- Create: `.gitignore`
- Create: `.dockerignore`

- [ ] **Step 1: Write .gitignore**

```
node_modules/
dist/
.astro/
.env
.env.*
!.env.example
.DS_Store
*.log
```

- [ ] **Step 2: Write .dockerignore**

```
node_modules
dist
.astro
.git
.env
.env.*
docs
*.log
.DS_Store
README.md
```

- [ ] **Step 3: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add .gitignore .dockerignore
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add gitignore and dockerignore"
```

### Task 4: Create dev Dockerfile and docker-compose.yml

**Files:**
- Create: `Dockerfile.dev`
- Create: `docker-compose.yml`

- [ ] **Step 1: Write Dockerfile.dev**

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
EXPOSE 4321
CMD ["npm", "run", "dev"]
```

- [ ] **Step 2: Write docker-compose.yml** (prod service stub for now; we'll fill the prod Dockerfile in Chunk 7)

```yaml
services:
  web-dev:
    build:
      context: .
      dockerfile: Dockerfile.dev
    profiles: ["dev"]
    ports:
      - "127.0.0.1:4321:4321"
    volumes:
      - .:/app
      - /app/node_modules
    restart: unless-stopped
    mem_limit: 1g

  web:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "127.0.0.1:3060:80"
    restart: unless-stopped
    mem_limit: 256m
```

Note: `web` will fail to build until Chunk 7 — that's expected. Use `--profile dev` for now.

- [ ] **Step 3: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add Dockerfile.dev docker-compose.yml
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add dev Dockerfile and compose with dev profile"
```

### Task 5: Scaffold minimal Astro entrypoint and verify dev container

**Files:**
- Create: `src/pages/index.astro`
- Create: `src/styles/global.css`

- [ ] **Step 1: Write minimal global.css**

```css
@import "tailwindcss";
```

- [ ] **Step 2: Write minimal index.astro**

```astro
---
import '../styles/global.css';
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width" />
    <title>Builds by Auto</title>
  </head>
  <body class="bg-white text-black p-8">
    <h1 class="text-3xl font-bold">Builds by Auto — placeholder</h1>
  </body>
</html>
```

- [ ] **Step 3: Generate package-lock.json on the host (without installing Node locally)**

Use a throwaway container that bind-mounts the project so the lockfile lands on the host:

```bash
cd /home/bigbox/code/buildsbyautowebsite
docker run --rm -v "$PWD":/app -w /app node:22-alpine npm install --package-lock-only
ls -la package-lock.json
```

Expected: `package-lock.json` exists at the repo root. This file must be committed; the prod `Dockerfile` (Chunk 7) uses `npm ci` which requires it.

- [ ] **Step 4: Build the dev image and start the dev server**

```bash
docker compose --profile dev build web-dev
docker compose --profile dev up -d web-dev
docker compose --profile dev logs web-dev | tail -20
```

Expected: log shows `Local: http://localhost:4321/` within ~5s.

```bash
docker compose --profile dev up -d web-dev
docker compose --profile dev logs web-dev | tail -20
```

Expected: log shows `Local: http://localhost:4321/` within ~5s.

- [ ] **Step 5: Smoke test**

```bash
curl -sI http://127.0.0.1:4321/
```

Expected: `HTTP/1.1 200 OK`. From a LAN machine, browse to `http://192.168.1.82:4321/` and confirm the placeholder text renders.

- [ ] **Step 6: Stop dev server**

```bash
docker compose --profile dev down
```

- [ ] **Step 7: Commit (lockfile + scaffold)**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add package-lock.json src/
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Scaffold minimal Astro entrypoint"
```

---

## Chunk 2: Design tokens, base layout, nav, footer

### Task 6: Define design tokens in global.css

**Files:**
- Modify: `src/styles/global.css`

- [ ] **Step 1: Replace global.css content**

```css
@import "tailwindcss";
@import "@fontsource/fraunces/400.css";
@import "@fontsource/fraunces/600.css";
@import "@fontsource/inter/400.css";
@import "@fontsource/inter/500.css";
@import "@fontsource/inter/600.css";
@import "@fontsource/jetbrains-mono/400.css";

@theme {
  --color-bg: #FAFAF7;
  --color-ink: #1A1A1A;
  --color-ink-muted: #5A5A5A;
  --color-rule: #E5E3DD;
  --color-accent: #2952CC; /* electric blue — placeholder, may swap to warm orange in polish */

  --font-display: "Fraunces", ui-serif, Georgia, serif;
  --font-sans: "Inter", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
}

html {
  font-family: var(--font-sans);
  background: var(--color-bg);
  color: var(--color-ink);
  -webkit-font-smoothing: antialiased;
}

body {
  font-feature-settings: "ss01", "cv11";
}

h1, h2, h3 {
  font-family: var(--font-display);
  font-weight: 600;
  letter-spacing: -0.02em;
}

.font-mono { font-family: var(--font-mono); }
```

- [ ] **Step 2: Verify build**

```bash
docker compose run --rm web-dev npm run check
docker compose run --rm web-dev npm run build
```

Expected: 0 errors, 0 warnings.

- [ ] **Step 3: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/styles/global.css
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add design tokens and font imports"
```

### Task 7: Create BaseLayout

**Files:**
- Create: `src/layouts/BaseLayout.astro`

- [ ] **Step 1: Write BaseLayout.astro**

```astro
---
import '../styles/global.css';
import Nav from '../components/Nav.astro';
import Footer from '../components/Footer.astro';

interface Props {
  title: string;
  description?: string;
}

const { title, description = 'I build websites and automate everything around them. Custom websites, business automation, and AI integrations.' } = Astro.props;
const canonical = new URL(Astro.url.pathname, Astro.site).toString();
---
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={canonical} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={canonical} />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
  </head>
  <body class="min-h-screen flex flex-col">
    <Nav />
    <main class="flex-1"><slot /></main>
    <Footer />
  </body>
</html>
```

- [ ] **Step 2: Skip verification — depends on Nav and Footer (next tasks)**

### Task 8: Create Nav and MobileMenu

**Files:**
- Create: `src/components/Nav.astro`
- Create: `src/components/MobileMenu.astro`

- [ ] **Step 1: Write Nav.astro**

```astro
---
const links = [
  { href: '/#services', label: 'Services' },
  { href: '/#work', label: 'Work' },
  { href: '/#about', label: 'About' },
  { href: '/#contact', label: 'Contact' },
];
---
<header class="sticky top-0 z-40 bg-[var(--color-bg)]/85 backdrop-blur border-b border-[var(--color-rule)]">
  <div class="max-w-[1100px] mx-auto px-6 py-4 flex items-center justify-between">
    <a href="/" class="font-display text-xl font-semibold tracking-tight">Builds by Auto</a>
    <nav class="hidden md:flex items-center gap-8 text-sm">
      {links.map(l => <a href={l.href} class="hover:text-[var(--color-accent)] transition-colors">{l.label}</a>)}
    </nav>
    <a href="/#contact" class="hidden md:inline-block bg-[var(--color-ink)] text-[var(--color-bg)] px-4 py-2 text-sm rounded-sm hover:bg-[var(--color-accent)] transition-colors">Book a call</a>
    <details class="md:hidden">
      <summary class="cursor-pointer list-none p-2" aria-label="Open menu">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
      </summary>
      <div class="absolute right-6 top-16 bg-[var(--color-bg)] border border-[var(--color-rule)] rounded-sm p-4 flex flex-col gap-3 min-w-48">
        {links.map(l => <a href={l.href} class="text-sm">{l.label}</a>)}
        <a href="/#contact" class="bg-[var(--color-ink)] text-[var(--color-bg)] px-4 py-2 text-sm text-center">Book a call</a>
      </div>
    </details>
  </div>
</header>
```

(Using `<details>`/`<summary>` for the mobile menu = zero JS island needed. Keeps the spec's "ships ~zero JS" goal honest.)

- [ ] **Step 2: Skip MobileMenu — `<details>` covers it. Delete the planned file from the structure.**

(Updating the file structure: `MobileMenu.astro` is no longer needed.)

- [ ] **Step 3: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/components/Nav.astro
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add sticky nav with details-based mobile menu"
```

### Task 9: Create Footer

**Files:**
- Create: `src/components/Footer.astro`

- [ ] **Step 1: Write Footer.astro**

```astro
---
const year = new Date().getFullYear();
---
<footer class="border-t border-[var(--color-rule)] mt-24">
  <div class="max-w-[1100px] mx-auto px-6 py-10 flex flex-col md:flex-row justify-between gap-4 text-sm text-[var(--color-ink-muted)]">
    <p>&copy; {year} Builds by Auto.</p>
    <p class="font-mono">autobb.app</p>
  </div>
</footer>
```

- [ ] **Step 2: Update index.astro to use BaseLayout**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
---
<BaseLayout title="Builds by Auto — Websites and automations for businesses that need to ship">
  <section class="max-w-[1100px] mx-auto px-6 py-24">
    <h1 class="text-5xl">Builds by Auto — placeholder</h1>
  </section>
</BaseLayout>
```

- [ ] **Step 3: Verify build + smoke test**

```bash
docker compose run --rm web-dev npm run build
docker compose --profile dev up -d web-dev
curl -s http://127.0.0.1:4321/ | grep -o '<title>[^<]*</title>'
```

Expected: build succeeds; curl returns the title tag with full text. Visually confirm nav and footer in browser at `http://192.168.1.82:4321/`.

- [ ] **Step 4: Stop dev and commit**

```bash
docker compose --profile dev down
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add Footer; wire homepage through BaseLayout"
```

---

## Chunk 3: Homepage sections (Hero, Services, Work preview, About)

### Task 10: Hero section

**Files:**
- Create: `src/components/Hero.astro`

- [ ] **Step 1: Write Hero.astro**

```astro
---
---
<section class="max-w-[1100px] mx-auto px-6 pt-20 pb-24 md:pt-32 md:pb-40">
  <p class="font-mono text-sm text-[var(--color-ink-muted)] mb-6">// builds by auto</p>
  <h1 class="font-display text-4xl md:text-6xl leading-[1.05] max-w-3xl">
    I build the website. Then I automate everything around it.
  </h1>
  <p class="mt-8 text-lg md:text-xl text-[var(--color-ink-muted)] max-w-2xl leading-relaxed">
    Custom websites, business automation, and AI integrations for teams that are tired of doing things by hand.
  </p>
  <div class="mt-10 flex flex-wrap gap-4">
    <a href="/#contact" class="bg-[var(--color-ink)] text-[var(--color-bg)] px-6 py-3 rounded-sm hover:bg-[var(--color-accent)] transition-colors">Book a 20-min call</a>
    <a href="/#work" class="border border-[var(--color-rule)] px-6 py-3 rounded-sm hover:border-[var(--color-ink)] transition-colors">See recent work</a>
  </div>
  <ul class="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 max-w-3xl">
    <li class="border-l-2 border-[var(--color-accent)] pl-4">
      <p class="font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)]">Senior</p>
      <p class="text-sm mt-1">One engineer, deep stack. No hand-offs.</p>
    </li>
    <li class="border-l-2 border-[var(--color-accent)] pl-4">
      <p class="font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)]">Shipped</p>
      <p class="text-sm mt-1">Real production projects you can click on.</p>
    </li>
    <li class="border-l-2 border-[var(--color-accent)] pl-4">
      <p class="font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)]">Direct</p>
      <p class="text-sm mt-1">No project managers in the middle. Just builds.</p>
    </li>
  </ul>
</section>
```

- [ ] **Step 2: Update index.astro to render Hero**

Replace the placeholder `<section>` with:

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Hero from '../components/Hero.astro';
---
<BaseLayout title="Builds by Auto — Websites and automations for businesses that need to ship">
  <Hero />
</BaseLayout>
```

- [ ] **Step 3: Verify build, visually inspect, commit**

```bash
docker compose run --rm web-dev npm run check
docker compose run --rm web-dev npm run build
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add hero section with primary CTA and signal bullets"
```

### Task 11: ServiceCard + ServicesSection

**Files:**
- Create: `src/components/ServiceCard.astro`
- Create: `src/components/ServicesSection.astro`

- [ ] **Step 1: Write ServiceCard.astro**

```astro
---
interface Props {
  title: string;
  description: string;
  range: string;
  examples: string[];
}
const { title, description, range, examples } = Astro.props;
---
<article class="border-t border-[var(--color-rule)] pt-8 grid md:grid-cols-[1fr_2fr] gap-8">
  <div>
    <h3 class="text-2xl">{title}</h3>
    <p class="font-mono text-xs mt-3 text-[var(--color-ink-muted)]">{range}</p>
  </div>
  <div>
    <p class="text-base leading-relaxed">{description}</p>
    <ul class="mt-4 flex flex-wrap gap-2">
      {examples.map(e => <li class="font-mono text-xs px-2 py-1 border border-[var(--color-rule)] rounded-sm">{e}</li>)}
    </ul>
  </div>
</article>
```

- [ ] **Step 2: Write ServicesSection.astro**

```astro
---
import ServiceCard from './ServiceCard.astro';

const services = [
  {
    title: 'Custom Websites',
    description: 'Marketing sites, e-commerce, and small web apps. SEO, analytics, and a CMS if you need one. Built to load fast and stay maintainable.',
    range: '$1k–$10k',
    examples: ['Astro', 'Next.js', 'Stripe', 'Sanity', 'Cloudflare'],
  },
  {
    title: 'Business Automation',
    description: 'Internal tools, workflow automation, and integrations between the systems your team is doing by hand. If your ops are spreadsheets duct-taped to email, I can fix that.',
    range: '$5k–$25k+',
    examples: ['TypeScript', 'Postgres', 'n8n', 'Temporal', 'APIs'],
  },
  {
    title: 'AI Integrations',
    description: 'Custom agents, RAG over your documents, and automation pipelines that use LLMs where they actually help. I built sovguard — an open-source prompt-injection defense — so I know what AI in production really looks like.',
    range: '$5k–$30k+',
    examples: ['Claude API', 'OpenAI', 'embeddings', 'agents', 'MCP'],
  },
];
---
<section id="services" class="max-w-[1100px] mx-auto px-6 py-20 scroll-mt-20">
  <header class="mb-12">
    <p class="font-mono text-sm text-[var(--color-ink-muted)]">// what i build</p>
    <h2 class="font-display text-3xl md:text-4xl mt-2">Three tracks. One engineer.</h2>
  </header>
  <div class="flex flex-col gap-12">
    {services.map(s => <ServiceCard {...s} />)}
  </div>
</section>
```

- [ ] **Step 3: Add ServicesSection to index.astro**

After `<Hero />`, add `<ServicesSection />` and the matching import.

- [ ] **Step 4: Build, smoke, commit**

```bash
docker compose run --rm web-dev npm run check
docker compose run --rm web-dev npm run build
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add Services section with three tracks"
```

### Task 12: AboutSection

**Files:**
- Create: `src/components/AboutSection.astro`

- [ ] **Step 1: Write AboutSection.astro**

```astro
---
const shipped = [
  { name: 'Junction41', desc: 'Sovereign-data infrastructure platform — agent SDK, dispatcher, jailbox.', href: 'https://junction41.io' },
  { name: 'Sovguard', desc: 'Open-source prompt-injection detection and safe message delivery for AI agents.', href: 'https://sovguard.io' },
];
---
<section id="about" class="max-w-[1100px] mx-auto px-6 py-20 scroll-mt-20">
  <header class="mb-12">
    <p class="font-mono text-sm text-[var(--color-ink-muted)]">// who's auto</p>
    <h2 class="font-display text-3xl md:text-4xl mt-2">A senior engineer who ships.</h2>
  </header>
  <div class="grid md:grid-cols-[2fr_1fr] gap-12">
    <div class="prose-content space-y-4 text-base leading-relaxed max-w-2xl">
      <p>I'm Auto. I build full-stack web applications and the back-office automation that keeps a business running underneath them. I work directly with founders and operators — no agency layer, no project managers translating between us.</p>
      <p>My recent work is in agent infrastructure (Junction41), AI safety tooling (Sovguard), and trading automation. Before that: a decade across web, distributed systems, and DevOps. I've shipped things that real people use.</p>
      <p>I'm picky about projects. If we're a fit, I'll tell you. If we're not, I'll tell you that too — and usually point you toward someone who is.</p>
    </div>
    <aside class="border-l border-[var(--color-rule)] pl-6">
      <p class="font-mono text-xs uppercase tracking-wider text-[var(--color-ink-muted)] mb-4">Recent</p>
      <ul class="space-y-4">
        {shipped.map(s => (
          <li>
            <a href={s.href} class="font-medium hover:text-[var(--color-accent)] transition-colors" target="_blank" rel="noopener">{s.name} →</a>
            <p class="text-sm text-[var(--color-ink-muted)] mt-1">{s.desc}</p>
          </li>
        ))}
      </ul>
    </aside>
  </div>
</section>
```

- [ ] **Step 2: Add to index.astro after ServicesSection**

- [ ] **Step 3: Build, smoke, commit**

```bash
docker compose run --rm web-dev npm run check
docker compose run --rm web-dev npm run build
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add About section with bio and shipped list"
```

### Task 13: WorkCard + WorkSection (preview cards)

**Files:**
- Create: `src/components/WorkCard.astro`
- Create: `src/components/WorkSection.astro`

- [ ] **Step 1: Write WorkCard.astro**

```astro
---
interface Props {
  slug: string;
  title: string;
  summary: string;
  stack: string[];
  liveUrl: string;
}
const { slug, title, summary, stack, liveUrl } = Astro.props;
---
<a href={`/work/${slug}`} class="block border border-[var(--color-rule)] rounded-sm p-8 hover:border-[var(--color-ink)] transition-colors group">
  <div class="flex items-baseline justify-between mb-4">
    <h3 class="text-2xl group-hover:text-[var(--color-accent)] transition-colors">{title}</h3>
    <span class="font-mono text-xs text-[var(--color-ink-muted)]">case study →</span>
  </div>
  <p class="text-base leading-relaxed text-[var(--color-ink-muted)] mb-6">{summary}</p>
  <div class="flex items-center justify-between">
    <ul class="flex flex-wrap gap-2">
      {stack.slice(0, 4).map(s => <li class="font-mono text-xs px-2 py-1 bg-[var(--color-rule)]/40 rounded-sm">{s}</li>)}
    </ul>
    <span class="font-mono text-xs text-[var(--color-accent)]">{liveUrl.replace('https://', '')} ↗</span>
  </div>
</a>
```

- [ ] **Step 2: Write WorkSection.astro**

```astro
---
import { getCollection } from 'astro:content';
import WorkCard from './WorkCard.astro';

const work = await getCollection('work');
const sorted = work.sort((a, b) => a.data.order - b.data.order);
---
<section id="work" class="max-w-[1100px] mx-auto px-6 py-20 scroll-mt-20">
  <header class="mb-12">
    <p class="font-mono text-sm text-[var(--color-ink-muted)]">// selected work</p>
    <h2 class="font-display text-3xl md:text-4xl mt-2">Things I've actually shipped.</h2>
  </header>
  <div class="grid md:grid-cols-2 gap-6">
    {sorted.map(w => (
      <WorkCard
        slug={w.id}
        title={w.data.title}
        summary={w.data.summary}
        stack={w.data.stack}
        liveUrl={w.data.liveUrl}
      />
    ))}
  </div>
</section>
```

- [ ] **Step 3: Add to index.astro between Hero and Services (per spec section order)**

Final import + render order in index.astro:
```astro
<Hero />
<ServicesSection />
<WorkSection />
<AboutSection />
<ContactSection />  // not yet built
```

- [ ] **Step 4: Skip build verification — depends on content collection (Chunk 4). Commit anyway:**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add WorkCard and WorkSection (uses content collection)"
```

---

## Chunk 4: Case study content collection + dynamic pages

### Task 14: Define content collection schema

**Files:**
- Create: `src/content/config.ts`

- [ ] **Step 1: Write content collection config**

```ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const work = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    stack: z.array(z.string()),
    liveUrl: z.string().url(),
    order: z.number(),
    publishedAt: z.coerce.date(),
  }),
});

export const collections = { work };
```

- [ ] **Step 2: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/content/config.ts
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Define work content collection schema"
```

### Task 15: Write junction41.mdx

**Files:**
- Create: `src/content/work/junction41.mdx`

- [ ] **Step 1: Write junction41.mdx**

```mdx
---
title: "Junction41"
summary: "Sovereign-data infrastructure for AI agents — SDK, dispatcher, isolated execution sandbox."
stack: ["TypeScript", "Postgres", "Docker", "MCP", "Cloudflare Tunnels"]
liveUrl: "https://junction41.io"
order: 1
publishedAt: 2026-04-01
---

## What it is

Junction41 is an infrastructure platform for running AI agents that need access to sovereign data — proprietary, regulated, or otherwise sensitive information that can't leave a controlled environment. It provides three things working together: an agent SDK that developers build against, a dispatcher that routes tasks to the right execution environment, and a "jailbox" that gives an agent isolated, audited access to data and tools.

## Why it exists

Most AI agent frameworks assume the agent runs in a trusted environment with access to whatever it asks for. That's fine for demos. It falls apart the moment an agent needs to touch a customer database, run code on production data, or operate in any environment with real compliance requirements. Junction41 was built to be the boring, secure plumbing underneath.

## What I built

I designed and built the full stack: the SDK (TypeScript, distributed as a package), the dispatcher service (HTTP API + Postgres for job state), the jailbox runtime (Docker-based sandboxing with capability-scoped tool access), and the MCP server that exposes Junction41 to Claude and other LLMs as a set of tools. I also handled deployment — Cloudflare tunnels for public endpoints, systemd services for the daemons, monitoring.

## Outcome

Live at [junction41.io](https://junction41.io). Currently powering several agents in production environments with real data sensitivity requirements. The codebase is structured to be operated by a small team and observed by people who aren't its authors.
```

- [ ] **Step 2: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/content/work/junction41.mdx
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add Junction41 case study"
```

### Task 16: Write sovguard.mdx

**Files:**
- Create: `src/content/work/sovguard.mdx`

- [ ] **Step 1: Write sovguard.mdx**

```mdx
---
title: "Sovguard"
summary: "Open-source prompt-injection detection and safe message delivery engine for AI agents."
stack: ["TypeScript", "SQLite", "Pattern matching", "LLM eval", "Docker"]
liveUrl: "https://sovguard.io"
order: 2
publishedAt: 2026-03-15
---

## What it is

Sovguard is an open-source engine that sits in front of an LLM application and scans incoming messages for prompt-injection attempts before they reach the model. It maintains a continuously-updated pattern library, runs structural and semantic checks, and ships a pentest harness that lets you measure your own coverage against known attack categories.

## Why it exists

Prompt injection is the SQL injection of the agent era. There are no built-in mitigations in any major LLM API — the model trusts whatever text reaches it, including text that came from a tool result, a scraped webpage, or a user input. Most teams "handle" this by hoping nobody tries. Sovguard is the layer that does the actual checking.

## What I built

The full engine: a TypeScript scanner with pluggable detection modules, a pattern-scout script that crawls public injection corpora and keeps the rule set fresh, a server mode for running it as a sidecar, a pentest runner with ~200 attack scenarios, and a monitoring dashboard. The whole thing runs in Docker, ships as an npm package, and is permissively licensed.

## Outcome

Open-sourced at [sovguard.io](https://sovguard.io) with an MIT license. The pentest harness has caught real regressions in my own work; I use it as a reference implementation when building anything with AI in the path of user input.
```

- [ ] **Step 2: Verify build now that content + collection exist**

```bash
docker compose run --rm web-dev npm run check
docker compose run --rm web-dev npm run build
```

Expected: 0 errors. Build output should show `/dist/index.html` plus `/dist/work/junction41/index.html` and `/dist/work/sovguard/index.html` once Task 17 is done — for now, expect the homepage to render with both work cards.

- [ ] **Step 3: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/content/work/sovguard.mdx
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add Sovguard case study"
```

### Task 17: Dynamic case study page

**Files:**
- Create: `src/pages/work/[...slug].astro`

- [ ] **Step 1: Write [...slug].astro**

```astro
---
import { getCollection, render } from 'astro:content';
import BaseLayout from '../../layouts/BaseLayout.astro';

export async function getStaticPaths() {
  const work = await getCollection('work');
  return work.map(entry => ({
    params: { slug: entry.id },
    props: { entry },
  }));
}

const { entry } = Astro.props;
const { Content } = await render(entry);
---
<BaseLayout title={`${entry.data.title} — Builds by Auto`} description={entry.data.summary}>
  <article class="max-w-[720px] mx-auto px-6 py-20">
    <a href="/#work" class="font-mono text-sm text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors">← back to work</a>
    <header class="mt-8 mb-12">
      <h1 class="font-display text-4xl md:text-5xl leading-tight">{entry.data.title}</h1>
      <p class="text-lg text-[var(--color-ink-muted)] mt-4">{entry.data.summary}</p>
      <div class="mt-6 flex flex-wrap items-center gap-3">
        <a href={entry.data.liveUrl} target="_blank" rel="noopener" class="font-mono text-sm text-[var(--color-accent)] hover:underline">{entry.data.liveUrl.replace('https://', '')} ↗</a>
        <span class="text-[var(--color-rule)]">·</span>
        <ul class="flex flex-wrap gap-2">
          {entry.data.stack.map(s => <li class="font-mono text-xs px-2 py-1 bg-[var(--color-rule)]/40 rounded-sm">{s}</li>)}
        </ul>
      </div>
    </header>
    <div class="prose-content [&>h2]:font-display [&>h2]:text-2xl [&>h2]:mt-12 [&>h2]:mb-4 [&>p]:text-base [&>p]:leading-relaxed [&>p]:mb-4">
      <Content />
    </div>
    <footer class="mt-16 pt-8 border-t border-[var(--color-rule)]">
      <p class="text-sm text-[var(--color-ink-muted)]">Want something like this built for you?</p>
      <a href="/#contact" class="inline-block mt-3 bg-[var(--color-ink)] text-[var(--color-bg)] px-5 py-2.5 rounded-sm hover:bg-[var(--color-accent)] transition-colors text-sm">Book a call →</a>
    </footer>
  </article>
</BaseLayout>
```

- [ ] **Step 2: Build and smoke test both case study pages**

```bash
docker compose run --rm web-dev npm run check
docker compose run --rm web-dev npm run build
docker compose --profile dev up -d web-dev
sleep 4
curl -sI http://127.0.0.1:4321/work/junction41/
curl -sI http://127.0.0.1:4321/work/sovguard/
docker compose --profile dev down
```

Expected: both return HTTP 200. Visually inspect at `http://192.168.1.82:4321/work/junction41` and `/work/sovguard`.

- [ ] **Step 3: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/pages/
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add dynamic case study page"
```

---

## Chunk 5: Cal.com lazy-loaded embed + Contact section

**Manual prerequisite:** Auto must create a Cal.com account and a "20-min discovery call" event type. Note the embed URL (e.g. `https://cal.com/auto-builds/discovery-20`). This URL is the only piece of user-supplied config.

### Task 18: CalEmbed island

**Files:**
- Create: `src/components/CalEmbed.astro`

- [ ] **Step 1: Write CalEmbed.astro**

```astro
---
interface Props {
  url: string;
  height?: string;
}
const { url, height = '700' } = Astro.props;
---
<div
  class="cal-embed-root w-full border border-[var(--color-rule)] rounded-sm overflow-hidden bg-[var(--color-rule)]/20"
  data-cal-url={url}
  data-cal-height={height}
  style={`min-height: ${height}px;`}
>
  <noscript>
    <div class="p-8 text-center">
      <p class="mb-4">JavaScript is disabled. Book a call directly:</p>
      <a href={url} target="_blank" rel="noopener" class="text-[var(--color-accent)] underline">{url}</a>
    </div>
  </noscript>
</div>

<script>
  const roots = document.querySelectorAll<HTMLElement>('.cal-embed-root');
  if (roots.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const root = entry.target as HTMLElement;
        const url = root.dataset.calUrl!;
        const height = root.dataset.calHeight!;
        const iframe = document.createElement('iframe');
        iframe.src = url;
        iframe.title = 'Book a call with Auto';
        iframe.loading = 'lazy';
        iframe.style.width = '100%';
        iframe.style.height = `${height}px`;
        iframe.style.border = '0';
        root.replaceChildren(iframe);
        obs.unobserve(root);
      }
    }, { rootMargin: '200px' });
    roots.forEach(r => observer.observe(r));
  }
</script>
```

- [ ] **Step 2: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/components/CalEmbed.astro
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add lazy-loaded Cal.com embed island"
```

### Task 19: ContactSection + final homepage assembly

**Files:**
- Create: `src/components/ContactSection.astro`
- Modify: `src/pages/index.astro`

- [ ] **Step 1: Write ContactSection.astro**

The Cal.com URL should be configurable via env var `PUBLIC_CAL_URL`. Astro inlines `PUBLIC_*` vars at build time.

```astro
---
import CalEmbed from './CalEmbed.astro';
const calUrl = import.meta.env.PUBLIC_CAL_URL || 'https://cal.com/auto-builds/discovery-20';
---
<section id="contact" class="max-w-[1100px] mx-auto px-6 py-20 scroll-mt-20">
  <header class="mb-12 max-w-2xl">
    <p class="font-mono text-sm text-[var(--color-ink-muted)]">// let's talk</p>
    <h2 class="font-display text-3xl md:text-4xl mt-2">20 minutes. No pitch.</h2>
    <p class="mt-6 text-base leading-relaxed text-[var(--color-ink-muted)]">Pick a time that works. Tell me what you're trying to build or fix. If I can help, I'll tell you how. If I can't, I'll point you at someone who can.</p>
  </header>
  <CalEmbed url={calUrl} />
  <p class="mt-6 text-sm text-[var(--color-ink-muted)]">Or email <a href="mailto:hello@autobb.app" class="font-mono text-[var(--color-accent)] hover:underline">hello@autobb.app</a>.</p>
</section>
```

- [ ] **Step 2: Update index.astro to its final form**

```astro
---
import BaseLayout from '../layouts/BaseLayout.astro';
import Hero from '../components/Hero.astro';
import ServicesSection from '../components/ServicesSection.astro';
import WorkSection from '../components/WorkSection.astro';
import AboutSection from '../components/AboutSection.astro';
import ContactSection from '../components/ContactSection.astro';
---
<BaseLayout
  title="Builds by Auto — Websites and automations for businesses that need to ship"
  description="I build the website. Then I automate everything around it. Custom websites, business automation, and AI integrations by one senior engineer."
>
  <Hero />
  <ServicesSection />
  <WorkSection />
  <AboutSection />
  <ContactSection />
</BaseLayout>
```

- [ ] **Step 3: Add `.env.example` documenting the Cal URL var**

Create `.env.example`:
```
PUBLIC_CAL_URL=https://cal.com/your-handle/discovery-20
```

- [ ] **Step 4: Build, smoke, commit**

```bash
docker compose run --rm web-dev npm run check
docker compose run --rm web-dev npm run build
docker compose --profile dev up -d web-dev
sleep 4
curl -s http://127.0.0.1:4321/ | grep -c '<section id='
docker compose --profile dev down
```

Expected: build succeeds; curl returns `4` — one for each of services/work/about/contact. Hero has no `id` attribute by design (the brand link in Nav points to `/`, not `/#hero`).

- [ ] **Step 5: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/ .env.example
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add Contact section with lazy Cal.com embed; finalize homepage"
```

---

## Chunk 6: Visual polish + responsive + Lighthouse pass

### Task 20: Responsive pass

**Files:**
- Modify: any component with broken responsive behavior

- [ ] **Step 1: Start dev server**

```bash
docker compose --profile dev up -d web-dev
```

- [ ] **Step 2: Manually inspect at three breakpoints**

From a LAN browser at `http://192.168.1.82:4321/`, use DevTools device toolbar to test:
- 375px (iPhone SE)
- 768px (iPad portrait)
- 1280px (desktop)

Check on `/`, `/work/junction41`, `/work/sovguard`. Note any overflow, broken layout, or unreadable text. Fix in respective component files.

- [ ] **Step 3: Stop dev, build, commit any fixes**

```bash
docker compose --profile dev down
docker compose run --rm web-dev npm run build
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Responsive fixes from manual breakpoint pass" || echo "no fixes needed"
```

### Task 21: Accent color decision

**Files:**
- Modify: `src/styles/global.css`

- [ ] **Step 1: Decide accent**

Two candidates from the spec: electric blue `#2952CC` (current placeholder) or warm orange `#D9531E`. Test both:

```bash
# In src/styles/global.css, swap the --color-accent value, run:
docker compose --profile dev up -d web-dev
# Visually compare. Pick one based on which feels more "senior engineer's site" vs "agency template."
docker compose --profile dev down
```

Recommendation: warm orange reads warmer/less corporate; blue reads safer/more enterprise. For a B-tier-leaning consultancy, blue is the conservative pick.

- [ ] **Step 2: Lock in the choice and commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/styles/global.css
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Lock accent color"
```

### Task 22: Lighthouse audit

**Files:**
- Modify: any file revealed by Lighthouse to need fixing

- [ ] **Step 1: Build prod-output locally and serve via temp container**

The Cal.com iframe will be the main perf risk. Run Lighthouse against the local dev server first to get a baseline:

```bash
docker compose --profile dev up -d web-dev
```

From a machine with Chrome DevTools (or via `npx lighthouse-ci` if available), audit `http://192.168.1.82:4321/`. Target: ≥95 on Performance, Accessibility, Best Practices, SEO per Success Criteria.

- [ ] **Step 2: Address any regressions**

Common likely fixes:
- Missing `alt` text on images
- Missing `lang` attribute (already set in BaseLayout)
- Missing meta description (already set)
- Layout shift from font swap (consider `font-display: optional` for Fraunces if a problem)
- Cal.com iframe not lazy enough (it shouldn't load on first paint — verify in Network tab)

- [ ] **Step 3: Stop dev, commit any fixes**

```bash
docker compose --profile dev down
git -c user.email="hello@autobb.app" -c user.name="Auto" add src/ || true
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Lighthouse pass fixes" || echo "no fixes needed"
```

---

## Chunk 7: Production Docker + nginx + tunnel deploy

### Task 23: nginx.conf

**Files:**
- Create: `nginx.conf`

- [ ] **Step 1: Write nginx.conf**

```nginx
worker_processes auto;
events { worker_connections 1024; }

http {
    include       /etc/nginx/mime.types;
    default_type  application/octet-stream;

    sendfile        on;
    tcp_nopush      on;
    tcp_nodelay     on;
    keepalive_timeout 65;
    server_tokens   off;

    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types
        text/plain
        text/css
        text/javascript
        application/javascript
        application/json
        application/xml
        application/rss+xml
        image/svg+xml
        font/woff
        font/woff2;

    server {
        listen 80;
        server_name _;
        root /usr/share/nginx/html;
        index index.html;

        # Security headers
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;

        # Long cache for fingerprinted assets
        location /_astro/ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }

        # Fonts: long cache
        location ~* \.(woff2?|ttf|otf)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }

        # HTML: short cache (allows fast updates)
        location / {
            try_files $uri $uri/ $uri.html $uri/index.html =404;
            expires 5m;
            add_header Cache-Control "public, must-revalidate";
        }

        # Custom 404 fallback to homepage's 404 if Astro generates one; otherwise nginx default
        error_page 404 /404.html;
    }
}
```

- [ ] **Step 2: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add nginx.conf
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add production nginx config with caching and security headers"
```

### Task 24: Multi-stage production Dockerfile

**Files:**
- Create: `Dockerfile`

- [ ] **Step 1: Write Dockerfile**

```dockerfile
# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG PUBLIC_CAL_URL
ENV PUBLIC_CAL_URL=${PUBLIC_CAL_URL}
RUN npm run build

FROM nginx:alpine AS runtime
RUN rm /etc/nginx/conf.d/default.conf
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
```

- [ ] **Step 2: Update docker-compose.yml** to pass build arg

Replace the `web` service in `docker-compose.yml`:

```yaml
  web:
    build:
      context: .
      dockerfile: Dockerfile
      args:
        PUBLIC_CAL_URL: ${PUBLIC_CAL_URL:-https://cal.com/auto-builds/discovery-20}
    image: buildsbyautowebsite:latest
    container_name: buildsbyautowebsite
    ports:
      - "127.0.0.1:3060:80"
    restart: unless-stopped
    mem_limit: 256m
    cpus: 0.5
    healthcheck:
      test: ["CMD", "wget", "-qO-", "http://127.0.0.1/"]
      interval: 30s
      timeout: 3s
      retries: 3
```

- [ ] **Step 3: Build prod image**

```bash
cd /home/bigbox/code/buildsbyautowebsite
docker compose build web
```

Expected: build succeeds in ~60–120s. Image size should be < 50MB (nginx:alpine ~25MB + static assets).

- [ ] **Step 4: Start prod container, smoke test**

```bash
docker compose up -d web
sleep 3
curl -sI http://127.0.0.1:3060/
curl -sI http://127.0.0.1:3060/work/junction41/
curl -sI http://127.0.0.1:3060/work/sovguard/
curl -s http://127.0.0.1:3060/ | grep -o 'Builds by Auto'
```

Expected: all three HEAD requests return 200; the GET pipeline finds the brand string.

- [ ] **Step 5: Verify health**

```bash
docker compose ps
docker inspect buildsbyautowebsite --format '{{.State.Health.Status}}'
```

Expected: `healthy` after the start period elapses.

- [ ] **Step 6: Commit**

```bash
git -c user.email="hello@autobb.app" -c user.name="Auto" add Dockerfile docker-compose.yml
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Add multi-stage prod Dockerfile and compose service"
```

### Task 25: Update Cloudflare tunnel ingress

**Files:**
- Modify: `/home/bigbox/.cloudflared/config.yml` (host file, OUTSIDE the repo)

⚠️ **Critical ordering:** the catch-all `service: http_status:404` MUST remain the last entry. Insert the new rule above it.

- [ ] **Step 1: Read the current config and verify no shadowing rule exists**

```bash
cat /home/bigbox/.cloudflared/config.yml
```

Confirm there is no existing rule above the catch-all that matches the apex `autobb.app` (e.g. a wildcard `*.autobb.app` placed before the catch-all without an apex exclusion, or an existing apex entry from a prior change). The expected current state per the project memory: three subdomain rules (yard / wiki / charts) followed by the catch-all, no wildcard, no apex rule. If anything else is present above the catch-all, stop and reconcile before proceeding — the new rule may be shadowed or shadow something else.

- [ ] **Step 2: Back up the existing config**

```bash
sudo cp /home/bigbox/.cloudflared/config.yml /home/bigbox/.cloudflared/config.yml.bak.$(date +%Y%m%d)
```

- [ ] **Step 3: Edit the file**

Add the new ingress rule above the catch-all. The result should look like:

```yaml
tunnel: autobb
credentials-file: /home/bigbox/.cloudflared/c3f5d8a4-7c38-43b2-a36b-5e4794689564.json

ingress:
  # Yard Inventory — admin UI + JSON API (Fastify on :3050)
  - hostname: yard.autobb.app
    service: http://localhost:3050

  # Verus Wiki (full 242-page learning portal)
  - hostname: wiki.autobb.app
    service: http://localhost:5175

  # Chart Trader — trade visualization
  - hostname: charts.autobb.app
    service: http://localhost:8088

  # Builds by Auto — root marketing site
  - hostname: autobb.app
    service: http://localhost:3060

  # Catch-all (MUST stay last)
  - service: http_status:404
```

- [ ] **Step 4: Validate the config before reloading**

```bash
cloudflared tunnel ingress validate --config /home/bigbox/.cloudflared/config.yml
```

Expected: `OK`. If it errors, the syntax is wrong — fix before proceeding.

- [ ] **Step 5: Restart the tunnel service**

```bash
sudo systemctl restart autobb-tunnel
sudo systemctl status autobb-tunnel --no-pager | head -20
```

Expected: `active (running)`. Logs should show ingress rules loaded.

- [ ] **Step 6: Smoke test all routes (existing + new)**

```bash
curl -sI https://autobb.app/ | head -3
curl -sI https://yard.autobb.app/ | head -3
curl -sI https://wiki.autobb.app/ | head -3
curl -sI https://charts.autobb.app/ | head -3
```

Expected: all return 200 (or 401/403 if a service auth-gates — what matters is no 5xx and no 404 from Cloudflare itself).

- [ ] **Step 7: Commit a record of the change inside the repo (the host config is not version controlled here)**

Create `docs/deploy.md` capturing what was changed:

```bash
cat > /home/bigbox/code/buildsbyautowebsite/docs/deploy.md <<'EOF'
# Deploy Notes

## Cloudflare Tunnel ingress (one-time)

Added to `/home/bigbox/.cloudflared/config.yml` above the catch-all:

```yaml
- hostname: autobb.app
  service: http://localhost:3060
```

Restart with: `sudo systemctl restart autobb-tunnel`
Validate with: `cloudflared tunnel ingress validate --config /home/bigbox/.cloudflared/config.yml`

## Update / redeploy

```bash
cd /home/bigbox/code/buildsbyautowebsite
git pull
docker compose up -d --build web
```

## Rollback

```bash
docker compose down web
docker run -d --name buildsbyautowebsite -p 127.0.0.1:3060:80 buildsbyautowebsite:<previous-tag>
```
EOF

git -c user.email="hello@autobb.app" -c user.name="Auto" add docs/deploy.md
git -c user.email="hello@autobb.app" -c user.name="Auto" commit -m "Document deploy steps and tunnel ingress change"
```

### Task 26: Final live smoke test

- [ ] **Step 1: Test each route from the public internet**

From a machine outside the LAN (or from the bb host using `--resolve` to bypass local DNS):

```bash
curl -sI https://autobb.app/
curl -sI https://autobb.app/work/junction41/
curl -sI https://autobb.app/work/sovguard/
curl -s https://autobb.app/ | grep -o '<title>[^<]*</title>'
```

Expected: all 200; title contains "Builds by Auto".

- [ ] **Step 2: Verify existing subdomains still work**

```bash
curl -sI https://yard.autobb.app/
curl -sI https://wiki.autobb.app/
curl -sI https://charts.autobb.app/
```

Expected: all match their pre-change behavior (200 / auth challenge / whatever they were before).

- [ ] **Step 3: Verify Cal.com embed loads in browser**

Open `https://autobb.app/#contact` in a browser. Scroll to the contact section. Confirm:
- The placeholder area is visible above the fold
- The Cal.com iframe loads when scrolled into view (Network tab confirms a request to `cal.com` only after scroll)
- The booking widget renders and a test slot is selectable

- [ ] **Step 4: Run a final remote Lighthouse**

```bash
# From any machine with Chrome:
# Open https://autobb.app/ in incognito, run Lighthouse.
```

Expected: ≥95 on Performance, Accessibility, Best Practices, SEO. If Performance dips below 95 due to the Cal.com iframe even with lazy loading, that's expected — the success criterion was for first paint, which the lazy load preserves.

- [ ] **Step 5: Tag the launch commit**

```bash
cd /home/bigbox/code/buildsbyautowebsite
git -c user.email="hello@autobb.app" -c user.name="Auto" tag -a v0.1.0 -m "Builds by Auto v0.1.0 — initial launch"
```

---

## Done criteria (from spec §10)

- [ ] `https://autobb.app/` loads the homepage over HTTPS
- [ ] All three pages render correctly on desktop and mobile
- [ ] Cal.com embed loads and accepts a test booking
- [ ] Lighthouse ≥95 on Performance, Accessibility, Best Practices, SEO (first-paint)
- [ ] Total homepage weight < 500KB (no heavy JS bundles)
- [ ] Build completes inside Docker with no host `node`/`npm` invocation
- [ ] Existing autobb subdomains (yard, wiki, charts) continue working unchanged

---

## Post-launch follow-ups (NOT v1, captured for future)

- Replace placeholder favicon
- Generate a real OG image (`/public/og-default.png`) — text-based image with brand
- Tagline copy pass with 5–10 alternates
- Real testimonials section once first paid client closes
- Plausible or Umami self-hosted analytics container
- Consider self-hosting Cal.com if booking volume justifies the Postgres+Redis+Next.js stack
- CI/CD: GitHub webhook → bb pull + rebuild on push to main
