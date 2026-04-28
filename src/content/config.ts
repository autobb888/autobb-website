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
