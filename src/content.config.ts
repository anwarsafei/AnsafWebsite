import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORIES, PLACEHOLDERS } from './lib/projects';

const bilingual = z.object({ en: z.string().min(1), id: z.string().min(1) });

const projects = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/projects' }),
  schema: z.object({
    title: bilingual,
    summary: bilingual,
    body: bilingual,
    tech: z.array(z.enum(['VR', 'AR'])).min(1),
    category: z.enum(CATEGORIES),
    order: z.number().int(),
    featuredOrder: z.number().int().optional(),
    client: z.string().optional(),
    clientApproved: z.boolean().default(false),
    year: z.number().int().optional(),
    placeholder: z.enum(PLACEHOLDERS),
    media: z
      .object({
        poster: z.string().optional(),
        clip: z.string().optional(),
        stills: z.array(z.object({ src: z.string(), alt: bilingual })).max(4).default([]),
      })
      .default({ stills: [] }),
    posterAlt: bilingual,
    needsReview: z.boolean().default(true),
  }),
});

const clients = defineCollection({
  loader: file('./src/content/clients.json'),
  schema: z.object({
    id: z.string(),
    name: z.string(),
    order: z.number().int(),
    logo: z.string().optional(),
    show: z.boolean(),
    /** The client has agreed to be shown. Checked by `npm run launch-check`. */
    confirmed: z.boolean().default(false),
  }),
});

export const collections = { projects, clients };
