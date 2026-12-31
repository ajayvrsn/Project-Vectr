import type { IssuePriority } from './types';

export const priorityRank: Record<IssuePriority, number> = { HIGHEST: 5, HIGH: 4, MEDIUM: 3, LOW: 2, LOWEST: 1 };

export const columns = [
  { key: 'SELECTED', label: 'To do', color: '#999997' },
  { key: 'IN_PROGRESS', label: 'In progress', color: '#1972ed' },
  { key: 'IN_REVIEW', label: 'In review', color: '#ecad06' },
  { key: 'DONE', label: 'Done', color: '#21a15d' }
] as const;
