import type { z } from 'astro/zod';
import { homepageSchema } from './schema.mjs';
import saved from './homepage.json';

export type Homepage = z.infer<typeof homepageSchema>;
export type NoteEntry = Homepage['notes'][number];
export type EntryLink = NoteEntry['links'][number];

export function getHomepage(request: Request): Homepage {
  if (import.meta.env.DEV) {
    const drafts = (globalThis as typeof globalThis & {
      homepagePreviews?: Map<string, Homepage>;
    }).homepagePreviews;
    const draft = drafts?.get(request.headers.get('x-homepage-preview') ?? '');
    if (draft) return draft;
  }
  return homepageSchema.parse(saved);
}
