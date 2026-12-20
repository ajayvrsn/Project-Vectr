import { randomUUID } from 'node:crypto';
import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import {
  USERS,
  PROJECTS,
  EPICS,
  SPRINTS,
  ISSUES,
  COMMENTS,
  ACTIVITY_LOGS,
  ATTACHMENTS,
  generateIssueKey,
  addActivityLog
} from './db.js';
import { Issue, IssueStatus, SystemStats } from '../src/types.js';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'atlassian-jira-demo-jwt-secret-key-2026';

// Middleware to extract token user
const authenticate = (req: Request, res: Response, next: Function) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    // Default to Alex Rivers (Admin) if unauthenticated in preview mode
    (req as any).user = USERS[0];
    return next();
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = USERS.find(u => u.id === decoded.id) || USERS[0];
    (req as any).user = user;
    next();
  } catch (err) {
    (req as any).user = USERS[0];
    next();
  }
};

router.use(authenticate);

// =========================================
// AUTH ROUTES
// =========================================
router.post('/auth/login', (req: Request, res: Response) => {
  const { email } = req.body;
  let user = USERS.find(u => u.email.toLowerCase() === email?.toLowerCase());
  
  if (!user) {
    // Auto-create account for new login email
    user = {
      id: `user-${Date.now()}`,
      name: email?.split('@')[0] || 'User',
      email: email || 'user@demo.com',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      role: 'ADMIN',
      department: 'Engineering'
    };
    USERS.push(user);
  }
  
  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
  
  const refreshToken = jwt.sign(
    { id: user.id },
    JWT_SECRET,
    { expiresIn: '7d' }
  );

  res.json({
    message: 'Authentication successful',
    user,
    accessToken,
    refreshToken
  });
});

router.post('/auth/register', (req: Request, res: Response) => {
  const { name, email, password, role, department } = req.body;
  
  let existing = USERS.find(u => u.email.toLowerCase() === email?.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'User with this email already exists' });
  }

  const newUser = {
    id: `user-${Date.now()}`,
    name: name || email.split('@')[0],
    email: email,
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    role: role || 'DEVELOPER',
    department: department || 'Engineering'
  };

  USERS.push(newUser);

  const accessToken = jwt.sign(
    { id: newUser.id, email: newUser.email, role: newUser.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  res.status(201).json({
    message: 'User registered successfully',
    user: newUser,
    accessToken
  });
});

router.post('/auth/google', (req: Request, res: Response) => {
  const { email, name, avatar } = req.body;
  let user = USERS.find(u => u.email.toLowerCase() === email?.toLowerCase());

  if (!user) {
    user = {
      id: `user-google-${Date.now()}`,
      name: name || email.split('@')[0],
      email: email,
      avatar: avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      role: 'ADMIN',
      department: 'Google SSO'
    };
    USERS.push(user);
  }

  const accessToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  res.json({
    message: 'Google authentication successful',
    user,
    accessToken
  });
});

router.get('/auth/me', (req: Request, res: Response) => {
  res.json({ user: (req as any).user });
});

// =========================================
// USERS ROUTES
// =========================================
router.get('/users', (req: Request, res: Response) => {
  res.json({ users: USERS });
});

// =========================================
// PROJECTS ROUTES
// =========================================
router.get('/projects', (req: Request, res: Response) => {
  const currentUserId = (req as any).user?.id;
  // Return projects owned by or accessible to current user
  const userProjects = PROJECTS.filter(p => p.leadId === currentUserId);
  res.json({ projects: userProjects });
});

router.post('/projects', (req: Request, res: Response) => {
  const { name, key, description, category, icon } = req.body;
  const currentUserId = (req as any).user?.id || 'user-1';

  const newProj = {
    id: `proj-${randomUUID()}`,
    key: (key || name.substring(0, 4)).toUpperCase(),
    name,
    description: description || '',
    leadId: currentUserId,
    icon: icon || '⚡',
    category: category || 'Software Engineering'
  };
  PROJECTS.push(newProj);
  res.status(201).json({ project: newProj });
});

// =========================================
// EPICS & SPRINTS ROUTES
// =========================================
router.get('/epics', (req: Request, res: Response) => {
  const { projectId } = req.query;
  let filtered = EPICS;
  if (projectId) {
    filtered = EPICS.filter(e => e.projectId === projectId);
  }
  res.json({ epics: filtered });
});

router.post('/epics', (req: Request, res: Response) => {
  const { summary, description, color, projectId } = req.body;
  const proj = PROJECTS.find(p => p.id === projectId) || PROJECTS[0];
  const newEpic = {
    id: `epic-${Date.now()}`,
    key: `${proj.key}-EPIC-${EPICS.length + 1}`,
    summary,
    description: description || '',
    color: color || '#0052CC',
    projectId: proj.id,
    status: 'IN_PROGRESS' as const
  };
  EPICS.push(newEpic);
  res.status(201).json({ epic: newEpic });
});

router.get('/sprints', (req: Request, res: Response) => {
  const { projectId } = req.query;
  let filtered = SPRINTS;
  if (projectId) {
    filtered = SPRINTS.filter(s => s.projectId === projectId);
  }
  res.json({ sprints: filtered });
});

router.post('/sprints', (req: Request, res: Response) => {
  const { name, goal, startDate, endDate, projectId } = req.body;
  const newSprint = {
    id: `sprint-${Date.now()}`,
    name,
    goal: goal || '',
    startDate: startDate || new Date().toISOString(),
    endDate: endDate || new Date(Date.now() + 14 * 86400000).toISOString(),
    status: 'FUTURE' as const,
    projectId: projectId || PROJECTS[0].id
  };
  SPRINTS.push(newSprint);
  res.status(201).json({ sprint: newSprint });
});

router.patch('/sprints/:id', (req: Request, res: Response) => {
  const sprint = SPRINTS.find(s => s.id === req.params.id);
  if (!sprint) return res.status(404).json({ error: 'Sprint not found' });

  if (req.body.status) sprint.status = req.body.status;
  if (req.body.name) sprint.name = req.body.name;
  if (req.body.goal) sprint.goal = req.body.goal;

  res.json({ sprint });
});

// =========================================
// ISSUES ROUTES
// =========================================
router.get('/issues', (req: Request, res: Response) => {
  const { projectId, status, priority, type, assigneeId, sprintId, epicId, search } = req.query;

  let result = [...ISSUES];

  if (projectId) {
    result = result.filter(i => i.projectId === projectId);
  }
  if (status) {
    result = result.filter(i => i.status === status);
  }
  if (priority) {
    result = result.filter(i => i.priority === priority);
  }
  if (type) {
    result = result.filter(i => i.type === type);
  }
  if (assigneeId) {
    if (assigneeId === 'unassigned') {
      result = result.filter(i => !i.assigneeId);
    } else {
      result = result.filter(i => i.assigneeId === assigneeId);
    }
  }
  if (sprintId) {
    if (sprintId === 'backlog') {
      result = result.filter(i => !i.sprintId);
    } else {
      result = result.filter(i => i.sprintId === sprintId);
    }
  }
  if (epicId) {
    result = result.filter(i => i.epicId === epicId);
  }
  if (search && typeof search === 'string') {
    const query = search.toLowerCase();
    result = result.filter(i =>
      i.key.toLowerCase().includes(query) ||
      i.summary.toLowerCase().includes(query) ||
      i.description.toLowerCase().includes(query)
    );
  }

  // Sort by order or createdAt
  result.sort((a, b) => a.order - b.order);

  res.json({ issues: result, total: result.length });
});

router.get('/issues/:id', (req: Request, res: Response) => {
  const issue = ISSUES.find(i => i.id === req.params.id || i.key.toUpperCase() === req.params.id.toUpperCase());
  if (!issue) return res.status(404).json({ error: 'Issue not found' });

  const issueComments = COMMENTS.filter(c => c.issueId === issue.id);
  const issueActivity = ACTIVITY_LOGS.filter(a => a.issueId === issue.id);
  const issueAttachments = ATTACHMENTS.filter(a => a.issueId === issue.id);

  res.json({
    issue,
    comments: issueComments,
    activity: issueActivity,
    attachments: issueAttachments
  });
});

router.post('/issues', (req: Request, res: Response) => {
  const currentUser = (req as any).user || USERS[0];
  const {
    summary,
    description,
    type,
    priority,
    storyPoints,
    assigneeId,
    epicId,
    sprintId,
    projectId,
    labels,
    components
  } = req.body;

  if (!summary) {
    return res.status(400).json({ error: 'Summary is required' });
  }

  const projId = projectId || PROJECTS[0]?.id;
  const newIssueKey = generateIssueKey(projId);
  if (!newIssueKey) return res.status(404).json({ error: 'Project not found' });

  const newIssue: Issue = {
    id: `issue-${randomUUID()}`,
    key: newIssueKey,
    summary,
    description: description || '',
    type: type || 'STORY',
    status: sprintId ? 'SELECTED' : 'BACKLOG',
    priority: priority || 'MEDIUM',
    storyPoints: Number(storyPoints) || 0,
    reporterId: currentUser.id,
    assigneeId: assigneeId || undefined,
    epicId: epicId || undefined,
    sprintId: sprintId || undefined,
    projectId: projId,
    labels: Array.isArray(labels) ? labels : ['Backend'],
    components: Array.isArray(components) ? components : ['Core'],
    order: ISSUES.length + 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  ISSUES.unshift(newIssue);
  addActivityLog(newIssue.id, currentUser.id, 'issue', 'Created', `Created ${newIssue.key}`);

  res.status(201).json({ issue: newIssue });
});

router.patch('/issues/:id', (req: Request, res: Response) => {
  const currentUser = (req as any).user || USERS[0];
  const issueIndex = ISSUES.findIndex(i => i.id === req.params.id || i.key.toUpperCase() === req.params.id.toUpperCase());

  if (issueIndex === -1) {
    return res.status(404).json({ error: 'Issue not found' });
  }

  const existing = ISSUES[issueIndex];
  const updates = req.body;

  // Track activity fields
  ['summary', 'type', 'priority', 'status', 'assigneeId', 'storyPoints', 'sprintId', 'epicId'].forEach(field => {
    if (updates[field] !== undefined && updates[field] !== (existing as any)[field]) {
      addActivityLog(
        existing.id,
        currentUser.id,
        field,
        String((existing as any)[field] || 'None'),
        String(updates[field] || 'None')
      );
    }
  });

  const updatedIssue: Issue = {
    ...existing,
    ...updates,
    id: existing.id,
    key: existing.key,
    projectId: existing.projectId,
    updatedAt: new Date().toISOString()
  };

  ISSUES[issueIndex] = updatedIssue;
  res.json({ issue: updatedIssue });
});

router.patch('/issues/:id/status', (req: Request, res: Response) => {
  const currentUser = (req as any).user || USERS[0];
  const { status } = req.body;
  const issue = ISSUES.find(i => i.id === req.params.id || i.key.toUpperCase() === req.params.id.toUpperCase());

  if (!issue) return res.status(404).json({ error: 'Issue not found' });

  const oldStatus = issue.status;
  issue.status = status as IssueStatus;
  issue.updatedAt = new Date().toISOString();

  addActivityLog(issue.id, currentUser.id, 'status', oldStatus, status);

  res.json({ issue });
});

router.delete('/issues/:id', (req: Request, res: Response) => {
  const index = ISSUES.findIndex(i => i.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Issue not found' });

  const removed = ISSUES.splice(index, 1)[0];
  res.json({ message: 'Issue deleted successfully', issue: removed });
});

// =========================================
// COMMENTS & ATTACHMENTS
// =========================================
router.post('/issues/:id/comments', (req: Request, res: Response) => {
  const currentUser = (req as any).user || USERS[0];
  const { content } = req.body;

  if (!content) return res.status(400).json({ error: 'Comment content is required' });

  const issue = ISSUES.find(i => i.id === req.params.id || i.key.toUpperCase() === req.params.id.toUpperCase());
  if (!issue) return res.status(404).json({ error: 'Issue not found' });

  const newComment = {
    id: `comment-${Date.now()}`,
    issueId: issue.id,
    userId: currentUser.id,
    content,
    createdAt: new Date().toISOString()
  };

  COMMENTS.push(newComment);
  res.status(201).json({ comment: newComment });
});

router.post('/issues/:id/attachments', (req: Request, res: Response) => {
  const currentUser = (req as any).user || USERS[0];
  const { fileName, fileSize, fileType, url } = req.body;

  const issue = ISSUES.find(i => i.id === req.params.id || i.key.toUpperCase() === req.params.id.toUpperCase());
  if (!issue) return res.status(404).json({ error: 'Issue not found' });

  const newAtt = {
    id: `att-${Date.now()}`,
    issueId: issue.id,
    fileName: fileName || 'attachment.png',
    fileSize: fileSize || 102400,
    fileType: fileType || 'image/png',
    url: url || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80',
    uploadedAt: new Date().toISOString(),
    uploaderId: currentUser.id
  };

  ATTACHMENTS.push(newAtt);
  res.status(201).json({ attachment: newAtt });
});

// =========================================
// ANALYTICS & STATS
// =========================================
router.get('/analytics/stats', (req: Request, res: Response) => {
  const stats: SystemStats = {
    totalIssues: ISSUES.length,
    openBugs: ISSUES.filter(i => i.type === 'BUG' && i.status !== 'DONE').length,
    completedStoryPoints: ISSUES.filter(i => i.status === 'DONE').reduce((acc, curr) => acc + (curr.storyPoints || 0), 0),
    velocityPerSprint: [
      { sprintName: 'Sprint 12', planned: 22, completed: 18 },
      { sprintName: 'Sprint 13', planned: 25, completed: 24 },
      { sprintName: 'Sprint 14 (Active)', planned: 19, completed: 7 }
    ],
    distributionByStatus: {
      BACKLOG: ISSUES.filter(i => i.status === 'BACKLOG').length,
      SELECTED: ISSUES.filter(i => i.status === 'SELECTED').length,
      IN_PROGRESS: ISSUES.filter(i => i.status === 'IN_PROGRESS').length,
      IN_REVIEW: ISSUES.filter(i => i.status === 'IN_REVIEW').length,
      DONE: ISSUES.filter(i => i.status === 'DONE').length
    },
    distributionByType: {
      STORY: ISSUES.filter(i => i.type === 'STORY').length,
      BUG: ISSUES.filter(i => i.type === 'BUG').length,
      TASK: ISSUES.filter(i => i.type === 'TASK').length,
      EPIC: ISSUES.filter(i => i.type === 'EPIC').length,
      SUBTASK: ISSUES.filter(i => i.type === 'SUBTASK').length
    },
    distributionByPriority: {
      HIGHEST: ISSUES.filter(i => i.priority === 'HIGHEST').length,
      HIGH: ISSUES.filter(i => i.priority === 'HIGH').length,
      MEDIUM: ISSUES.filter(i => i.priority === 'MEDIUM').length,
      LOW: ISSUES.filter(i => i.priority === 'LOW').length,
      LOWEST: ISSUES.filter(i => i.priority === 'LOWEST').length
    }
  };

  res.json({ stats });
});

// =========================================
// SWAGGER / OPENAPI 3.0 SPEC JSON
// =========================================
router.get('/openapi.json', (req: Request, res: Response) => {
  res.json({
    openapi: '3.0.3',
    info: {
      title: 'Vectr. Issue Tracking System API',
      version: '1.0.0',
      description: 'Production-ready REST API for issue management, sprints, epics, comments, and analytics.'
    },
    paths: {
      '/api/v1/auth/login': {
        post: {
          summary: 'Authenticate User & Issue JWT Tokens',
          requestBody: {
            content: { 'application/json': { schema: { type: 'object', properties: { email: { type: 'string' } } } } }
          },
          responses: { '200': { description: 'JWT Access & Refresh token returned' } }
        }
      },
      '/api/v1/issues': {
        get: {
          summary: 'Search & List Issues with Filters',
          parameters: [
            { name: 'projectId', in: 'query', schema: { type: 'string' } },
            { name: 'status', in: 'query', schema: { type: 'string' } },
            { name: 'priority', in: 'query', schema: { type: 'string' } },
            { name: 'search', in: 'query', schema: { type: 'string' } }
          ],
          responses: { '200': { description: 'Array of filtered issues' } }
        },
        post: {
          summary: 'Create a new Issue',
          responses: { '201': { description: 'Issue created successfully' } }
        }
      },
      '/api/v1/issues/{id}/status': {
        patch: {
          summary: 'Transition Issue Workflow Status',
          responses: { '200': { description: 'Status updated and activity logged' } }
        }
      }
    }
  });
});

export default router;
