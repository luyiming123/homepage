export interface EntryLink {
  label: string;
  href: string;
}

export interface NoteEntry {
  id: string;
  title: string;
  date: string;
  category: string;
  links: EntryLink[];
  summary: string;
  topics?: string[];
}

export const notes: NoteEntry[] = [
  {
    id: 'martingales-stopping-times',
    title: 'Martingales, Stopping Times, and Convergence Theorems',
    date: 'Oct 2026',
    category: 'Expository Note',
    links: [
      {
        label: 'blog post',
        href: 'https://luyiming123.github.io/posts/martingales-stopping-times-convergence/',
      },
    ],
    topics: ['Probability Theory', 'Stochastic Processes'],
    summary:
      "Reading and lecture notes developing the foundations of discrete-time martingales: filtrations and adapted processes, conditional expectation and Jensen's inequality, stopping times, Doob's Optional Stopping Theorem, and martingale convergence theorems.",
  },
];
