export type IssueType = 'STORY' | 'BUG' | 'TASK' | 'EPIC' | 'SUBTASK';

export type IssueStatus = 'BACKLOG' | 'SELECTED' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE';

export type IssuePriority = 'HIGHEST' | 'HIGH' | 'MEDIUM' | 'LOW' | 'LOWEST';

export type UserRole = 'ADMIN' | 'PRODUCT_MANAGER' | 'DEVELOPER' | 'QA';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  role: UserRole;
  department: string;
}

export interface Account extends User {
  emailVerified: boolean;
}

export type MailMode = 'off' | 'preview' | 'smtp';

export interface Project {
  id: string;
  key: string;
  name: string;
  description: string;
  leadId: string;
  icon: string;
  category: string;
}

export interface Epic {
  id: string;
  key: string;
  summary: string;
  description: string;
  color: string;
  projectId: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'PLANNED';
}

export interface Sprint {
  id: string;
  name: string;
  goal: string;
  startDate: string;
  endDate: string;
  status: 'FUTURE' | 'ACTIVE' | 'CLOSED';
  projectId: string;
}

export interface Attachment {
  id: string;
  issueId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  url: string;
  uploadedAt: string;
  uploaderId: string;
}

export interface Comment {
  id: string;
  issueId: string;
  userId: string;
  content: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ActivityLog {
  id: string;
  issueId: string;
  userId: string;
  field: string;
  oldValue: string;
  newValue: string;
  timestamp: string;
}

export interface IssueLink {
  id: string;
  sourceIssueId: string;
  targetIssueId: string;
  type: 'BLOCKS' | 'BLOCKED_BY' | 'RELATES_TO' | 'DUPLICATES';
}

export interface Issue {
  id: string;
  key: string;
  summary: string;
  description: string;
  type: IssueType;
  status: IssueStatus;
  priority: IssuePriority;
  storyPoints: number;
  reporterId: string;
  assigneeId?: string;
  epicId?: string;
  sprintId?: string;
  projectId: string;
  parentIssueId?: string;
  labels: string[];
  components: string[];
  originalEstimateHours?: number;
  timeSpentHours?: number;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface SystemStats {
  totalIssues: number;
  openBugs: number;
  completedStoryPoints: number;
  velocityPerSprint: { sprintName: string; planned: number; completed: number }[];
  distributionByStatus: Record<IssueStatus, number>;
  distributionByType: Record<IssueType, number>;
  distributionByPriority: Record<IssuePriority, number>;
}
