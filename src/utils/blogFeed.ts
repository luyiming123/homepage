import { notes, type NoteEntry } from '../data/notes';

interface BlogIndexItem {
  title?: string;
  permalink?: string;
  summary?: string;
  content?: string;
}

const BLOG_INDEX_URL = 'https://luyiming123.github.io/index.json';

function normalizeUrl(url: string): string {
  return url.replace(/\/+$/, '').toLowerCase();
}

function makeId(url: string, index: number): string {
  const seg = url
    .replace(/\/+$/, '')
    .split('/')
    .filter(Boolean)
    .pop();
  const clean = (seg || `post-${index}`).replace(/[^a-zA-Z0-9_-]/g, '-');
  return `blog-${clean}`;
}

function cleanExcerpt(raw: string): string {
  const plain = raw.replace(/\s+/g, ' ').trim();
  if (!plain) return 'Blog post and study notes.';
  return plain.length > 220 ? `${plain.slice(0, 217)}...` : plain;
}

/**
 * Fetch latest posts from the Hugo blog index.json at build time,
 * merging with curated entries in src/data/notes.ts and falling back safely if offline.
 */
export async function getSyncedNotes(limit = 5): Promise<NoteEntry[]> {
  const curatedByUrl = new Map<string, NoteEntry>();
  for (const item of notes) {
    for (const link of item.links) {
      curatedByUrl.set(normalizeUrl(link.href), item);
    }
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(BLOG_INDEX_URL, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) {
      return notes.slice(0, limit);
    }

    const items = (await res.json()) as BlogIndexItem[];
    if (!Array.isArray(items) || items.length === 0) {
      return notes.slice(0, limit);
    }

    const merged: NoteEntry[] = [];
    const seenUrls = new Set<string>();

    for (let i = 0; i < items.length; i++) {
      const post = items[i];
      const permalink = (post.permalink || '').trim();
      const title = (post.title || '').trim();
      if (!permalink || !title) continue;
      if (!permalink.includes('/posts/')) continue;

      const norm = normalizeUrl(permalink);
      if (seenUrls.has(norm)) continue;
      seenUrls.add(norm);

      const curated = curatedByUrl.get(norm);
      if (curated) {
        merged.push(curated);
      } else {
        const isPaper = title.toLowerCase().includes('paper notes');
        merged.push({
          id: makeId(permalink, i),
          title,
          date: 'Blog Post',
          category: isPaper ? 'Paper Notes' : 'Blog Note',
          links: [{ label: 'blog post', href: permalink }],
          summary: cleanExcerpt(post.summary || post.content || ''),
        });
      }

      if (merged.length >= limit) break;
    }

    // Ensure curated entries not yet in live index.json are preserved
    for (const item of notes) {
      if (merged.length >= limit) break;
      const href = item.links[0]?.href;
      if (href && !seenUrls.has(normalizeUrl(href))) {
        merged.push(item);
      }
    }

    return merged.length > 0 ? merged : notes.slice(0, limit);
  } catch {
    return notes.slice(0, limit);
  }
}
