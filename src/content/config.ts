import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Single source of truth for project descriptions.
 *
 * Each field is rendered in exactly one context, so nothing gets described twice:
 *   tagline  → /building        (the one-line "what is this")
 *   summary  → homepage cards + case-study header
 *   body     → /work/<slug>     (the long-form case study)
 *
 * Change a description once and it updates everywhere it appears.
 */
const work = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/work' }),
  schema: z.object({
    title: z.string(),
    /** One line, shown under the title on /building. */
    tagline: z.string(),
    /** One line, shown on homepage cards and atop the case study. */
    summary: z.string(),
    /**
     * Where the project is going, not where it is — the homepage argues forward,
     * so it needs the destination. Status is the present-tense counterweight and
     * is rendered right next to it, so this may aim well past today.
     */
    horizon: z.string(),
    stack: z.array(z.string()),
    /** Short component labels shown as chips in the stack. */
    parts: z.array(z.string()).default([]),
    /** The numbers that carry the weight: { n: "121", label: "MCP tools" }. */
    figures: z.array(z.object({ n: z.string(), label: z.string() })).default([]),
    /** Literal status, e.g. "Live on testnet" / "Design stage — no implementation yet". */
    status: z.string(),
    /** Visual weight only: live = accent, partial = muted, design = faint. */
    statusTone: z.enum(['live', 'partial', 'design']),
    /** Omit when there is nothing deployed to link to. */
    liveUrl: z.string().url().optional(),
    /** Repo or package reference, shown as plain text. */
    repo: z.string().optional(),
    /**
     * The one action this project is ready for, matched to its maturity: install
     * it, watch it live, or stamp a moment. Rendered as the primary button on the
     * case study. Omit for a project with no next step to offer yet.
     */
    cta: z.object({ label: z.string(), href: z.string() }).optional(),
    /** Surfaced on the homepage. Everything appears on /building regardless. */
    featured: z.boolean().default(false),
    order: z.number(),
    publishedAt: z.coerce.date(),
  }),
});

export const collections = { work };
