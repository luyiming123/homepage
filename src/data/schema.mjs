import { z } from 'astro/zod';

const text = z.string();
const required = text.trim().min(1, 'Required');
const url = text.url().regex(/^https?:\/\//i, 'Use an HTTP or HTTPS URL');
const asset = text.regex(/^(?!.*\.\.)[\w/-]+\.[a-zA-Z0-9]+$/, 'Expected a local asset path');
const entry = z.object({
  id: required.regex(/^[a-zA-Z0-9_-]+$/),
  title: required,
  links: z.array(z.object({ label: required, href: url })),
});

export const homepageSchema = z.object({
  profile: z.object({
    nameEn: required, nameCn: text, role: text, affiliation: text, email: text.email(),
    githubHandle: text, githubUrl: url, blogUrl: url, blogDisplay: text, sourceUrl: url,
    avatarPath: asset, avatarAlt: text, avatarCaption: text, cvUrl: asset.or(z.literal('')),
    metaDescription: text, bioParagraphs: z.array(text),
    license: z.object({ name: required, url }),
  }),
  interestsIntro: text,
  interestTopics: z.array(z.object({ title: required, description: text })),
  syncBlog: z.boolean(),
  notes: z.array(entry.extend({
    date: text, category: text, summary: text, topics: z.array(text),
  })),
  publications: z.array(entry.extend({
    authors: text, venue: text, year: z.number().int().min(1000).max(9999), note: text, summary: text,
  })),
  projects: z.array(entry.extend({ period: text, description: text })),
  order: z.array(z.enum(['interests','notes','publications','projects','contact']))
    .length(5).refine(items => new Set(items).size === 5, 'Duplicate section'),
}).strict();
