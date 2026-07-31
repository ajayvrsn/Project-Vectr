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

// Helper Functions for Data Operations
export function generateIssueKey(projectId: string): string {
  const project = PROJECTS.find(p => p.id === projectId);
  const keyPrefix = project ? project.key : 'PROJ';
  const count = ISSUES.filter(i => i.projectId === projectId).length + 101;
  return `${keyPrefix}-${count}`;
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
