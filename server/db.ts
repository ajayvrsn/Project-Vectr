import { Issue, Project, User, Epic, Sprint, Comment, ActivityLog, Attachment, SystemStats, IssueStatus } from '../src/types.js';

// Registered Users in memory
export const USERS: User[] = [
  {
    id: 'user-1',
    name: 'Alex Rivers',
    email: 'alex.rivers@company.demo',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    role: 'ADMIN',
    department: 'Engineering Lead'
  }
];

// User-created Projects, Epics, Sprints, and Issues (Empty by default for fresh user workspaces)
export let PROJECTS: Project[] = [];

export let EPICS: Epic[] = [];

export let SPRINTS: Sprint[] = [];

export let ISSUES: Issue[] = [];

export let COMMENTS: Comment[] = [];

export let ACTIVITY_LOGS: ActivityLog[] = [];

export let ATTACHMENTS: Attachment[] = [];

// Match the lifetime of the in-memory store. Projects can share a key prefix.
const lastIssueNumbers = new Map<string, number>();
export function generateIssueKey(projectId: string): string {
  const project = PROJECTS.find(p => p.id === projectId);
  if (!project) return undefined;
  const number = (lastIssueNumbers.get(project.key) ?? 100) + 1;
  lastIssueNumbers.set(project.key, number);
  return `${project.key}-${number}`;
}

export function addActivityLog(issueId: string, userId: string, field: string, oldValue: string, newValue: string) {
  const log: ActivityLog = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    issueId,
    userId,
    field,
    oldValue,
    newValue,
    timestamp: new Date().toISOString()
  };
  ACTIVITY_LOGS.unshift(log);
}
