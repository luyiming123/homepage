import type { EntryLink } from './notes';

export interface ProjectEntry {
  id: string;
  title: string;
  period: string;
  description: string;
  links: EntryLink[];
}

export const projects: ProjectEntry[] = [];
