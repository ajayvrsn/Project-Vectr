import type { Issue, User } from './types';

type SearchableIssue = Pick<Issue, 'key' | 'summary' | 'description' | 'type' | 'priority' | 'status' | 'labels' | 'assigneeId'>;

export function searchIssues<T extends SearchableIssue>(
  issues: T[], query: string, users: Pick<User, 'id' | 'name'>[], currentUserId?: string
): T[] {
  const terms = query.toLowerCase().match(/\S+/g);
  if (!terms) return issues;
  const names = new Map(users.map(user => [user.id, user.name.toLowerCase()]));

  return issues.filter(issue => {
    const labels = (issue.labels ?? []).map(label => String(label).toLowerCase());
    const assignee = issue.assigneeId && names.get(issue.assigneeId);
    const text = [issue.key, issue.summary, issue.description, assignee, ...labels].join(' ').toLowerCase();
    return terms.every(term => {
      const filter = /^(type|status|priority|label|assignee):(.+)$/.exec(term);
      if (!filter) return text.includes(term);
      const [, field, value] = filter;
      switch (field) {
        case 'type': return issue.type.toLowerCase() === value;
        case 'status': return issue.status.toLowerCase() === value.replaceAll('-', '_');
        case 'priority': return issue.priority.toLowerCase() === value;
        case 'label': return labels.includes(value);
        case 'assignee':
          if (value === 'unassigned') return !issue.assigneeId;
          if (value === 'me') return !!currentUserId && issue.assigneeId === currentUserId;
          return assignee?.includes(value) ?? false;
      }
    });
  });
}
