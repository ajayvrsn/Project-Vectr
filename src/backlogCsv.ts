import type { Epic, Issue, User } from './types';

function cell(value: string | number) {
  const text = String(value);
  // Quoting alone does not stop spreadsheets from interpreting a cell as a formula.
  const literal = typeof value === 'string' && /^(?:[\t\r\n]|\s*[=+\-@])/.test(text) ? "'" + text : text;
  return '"' + literal.replaceAll('"', '""') + '"';
}

export function backlogCsv(
  issues: Pick<Issue, 'key' | 'summary' | 'type' | 'priority' | 'status' | 'storyPoints' | 'assigneeId' | 'epicId'>[],
  users: Pick<User, 'id' | 'name'>[], epics: Pick<Epic, 'id' | 'summary'>[]
) {
  const names = new Map(users.map(user => [user.id, user.name]));
  const titles = new Map(epics.map(epic => [epic.id, epic.summary]));
  const rows = [
    ['Key', 'Summary', 'Type', 'Priority', 'Status', 'Story points', 'Assignee', 'Epic'],
    ...issues.map(issue => [
      issue.key, issue.summary, issue.type, issue.priority, issue.status, issue.storyPoints,
      names.get(issue.assigneeId ?? '') ?? '', titles.get(issue.epicId ?? '') ?? ''
    ])
  ];
  return rows.map(row => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

export function downloadBacklog(issues: Issue[], users: User[], epics: Epic[]) {
  const blob = new Blob(['\uFEFF', backlogCsv(issues, users, epics)], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.href = url;
  link.download = 'vectr-backlog.csv';
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
