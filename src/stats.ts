import type { Issue, Sprint, SystemStats } from './types';
import { sprintProgress } from './sprintProgress';

export function projectStats(issues: Issue[], sprints: Sprint[]): SystemStats {
  const stats: SystemStats = {
    totalIssues: issues.length,
    openBugs: 0,
    completedStoryPoints: 0,
    velocityPerSprint: sprints.map(sprint => {
      const progress = sprintProgress(issues, sprint.id);
      return { sprintName: sprint.name, planned: progress.totalPoints, completed: progress.completedPoints };
    }),
    distributionByStatus: { BACKLOG: 0, SELECTED: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 },
    distributionByType: { STORY: 0, BUG: 0, TASK: 0, EPIC: 0, SUBTASK: 0 },
    distributionByPriority: { HIGHEST: 0, HIGH: 0, MEDIUM: 0, LOW: 0, LOWEST: 0 }
  };
  for (const issue of issues) {
    stats.distributionByStatus[issue.status]++;
    stats.distributionByType[issue.type]++;
    stats.distributionByPriority[issue.priority]++;
    if (issue.status === 'DONE') stats.completedStoryPoints += issue.storyPoints;
    else if (issue.type === 'BUG') stats.openBugs++;
  }
  return stats;
}
