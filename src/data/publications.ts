import type { EntryLink } from './notes';

export interface PublicationEntry {
  id: string;
  title: string;
  authors: string;
  venue: string;
  year: number;
  note?: string;
  links: EntryLink[];
  summary?: string;
}

export const publications: PublicationEntry[] = [
  // Example entry for future preprints or papers:
  // {
  //   id: 'example-paper-2027',
  //   title: 'Example Paper Title',
  //   authors: 'Yiming Lu, Coauthor Name',
  //   venue: 'Conference or Preprint Venue',
  //   year: 2027,
  //   note: 'Manuscript',
  //   links: [
  //     { label: 'arXiv', href: 'https://arxiv.org/abs/0000.00000' },
  //     { label: 'code', href: 'https://github.com/luyiming123/example' },
  //   ],
  //   summary: 'Concise one-paragraph technical summary of the main result.',
  // },
];
