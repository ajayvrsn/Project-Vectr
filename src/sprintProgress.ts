import type { Issue } from './types';

type SprintIssue = Pick<Issue, 'sprintId' | 'storyPoints' | 'status'>;

export function sprintProgress(issues: SprintIssue[], sprintId: string) {
  const planned = issues.filter(issue => issue.sprintId === sprintId);
  const complete = planned.filter(issue => issue.status === 'DONE');
  const points = (items: SprintIssue[]) => items.reduce((sum, issue) => sum + (Number(issue.storyPoints) || 0), 0);
  const total = planned.length;
  const done = complete.length;
  return {
    done, total,
    percent: total ? Math.floor(100 * done / total) : 0,
    totalPoints: points(planned),
    completedPoints: points(complete)
  };
}
