/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { searchIssues } from './issueSearch';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { BoardView } from './components/BoardView';
import { BacklogView } from './components/BacklogView';
import { EpicsView } from './components/EpicsView';
import { AnalyticsView } from './components/AnalyticsView';
import { SwaggerExplorer } from './components/SwaggerExplorer';
import { ArchitectureHub } from './components/ArchitectureHub';
import { IssueDetailModal } from './components/IssueDetailModal';
import { CreateIssueModal } from './components/CreateIssueModal';
import { CreateProjectModal } from './components/CreateProjectModal';
import { AuthPage } from './components/AuthPage';
import { Plus, FolderPlus, Sparkles, Layers, Zap } from 'lucide-react';
import {
  Project,
  User,
  Issue,
  Epic,
  Sprint,
  Comment,
  ActivityLog,
  Attachment,
  IssueStatus,
  IssueType,
  IssuePriority
} from './types';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return !!localStorage.getItem('vectr_auth_token') || !!localStorage.getItem('vectr_user');
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('vectr_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [allIssues, setIssues] = useState<Issue[]>([]);
  const [allEpics, setEpics] = useState<Epic[]>([]);
  const [allSprints, setSprints] = useState<Sprint[]>([]);
  const issues = allIssues.filter(issue => issue.projectId === currentProject?.id);
  const epics = allEpics.filter(epic => epic.projectId === currentProject?.id);
  const sprints = allSprints.filter(sprint => sprint.projectId === currentProject?.id);

  const [activeView, setActiveView] = useState<'board' | 'backlog' | 'epics' | 'analytics' | 'api-docs' | 'architecture'>('board');
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [selectedIssueComments, setSelectedIssueComments] = useState<Comment[]>([]);
  const [selectedIssueActivity, setSelectedIssueActivity] = useState<ActivityLog[]>([]);
  const [selectedIssueAttachments, setSelectedIssueAttachments] = useState<Attachment[]>([]);

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [duplicateSource, setDuplicateSource] = useState<Issue>();
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Sidebar toggle state
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const toggleSidebar = () => setIsSidebarOpen(prev => !prev);

  // Dark theme mode state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('vectr_theme');
    return saved === 'dark';
  });

  // Toggle Dark Theme Effect
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('vectr_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('vectr_theme', 'light');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => setIsDarkMode(prev => !prev);

  // Load Data for Authenticated User
  const loadData = async (token?: string, userObj?: User) => {
    const activeToken = token || localStorage.getItem('vectr_auth_token') || 'guest-token';
    const activeUser = userObj || currentUser;
    setLoading(true);

    try {
      const headers = { 'Authorization': `Bearer ${activeToken}` };

      const [projRes, usersRes, epicsRes, sprintsRes, issuesRes] = await Promise.all([
        fetch('/api/v1/projects', { headers }).then(r => r.json()),
        fetch('/api/v1/users', { headers }).then(r => r.json()),
        fetch('/api/v1/epics', { headers }).then(r => r.json()),
        fetch('/api/v1/sprints', { headers }).then(r => r.json()),
        fetch('/api/v1/issues', { headers }).then(r => r.json())
      ]);

      const userProjects: Project[] = projRes.projects || [];
      setProjects(userProjects);

      if (userProjects.length > 0) {
        setCurrentProject(userProjects[0]);
      } else {
        setCurrentProject(null);
      }

      setUsers(usersRes.users || []);
      if (!currentUser && usersRes.users && usersRes.users.length > 0) {
        setCurrentUser(usersRes.users[0]);
      }

      setEpics(epicsRes.epics || []);
      setSprints(sprintsRes.sprints || []);
      setIssues(issuesRes.issues || []);
    } catch (err) {
      console.error('Failed to load Vectr. workspace data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated]);

  const handleLoginSuccess = (user: User) => {
    localStorage.setItem('vectr_user', JSON.stringify(user));
    const token = localStorage.getItem('vectr_auth_token') || `token-${user.id}`;
    setCurrentUser(user);
    setIsAuthenticated(true);
    loadData(token, user);
  };

  const handleLogout = () => {
    localStorage.removeItem('vectr_auth_token');
    localStorage.removeItem('vectr_user');
    setIsAuthenticated(false);
    setCurrentUser(null);
    setCurrentProject(null);
    setProjects([]);
    setIssues([]);
    setEpics([]);
    setSprints([]);
  };

  // Create New Project
  const handleCreateProject = async (projectData: {
    name: string;
    key: string;
    description: string;
    category: string;
    icon: string;
  }) => {
    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      const res = await fetch('/api/v1/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(projectData)
      }).then(r => r.json());

      if (res.project) {
        setProjects(prev => [...prev, res.project]);
        setCurrentProject(res.project);
      }
    } catch (err) {
      console.error('Failed to create project:', err);
    }
  };

  // Fetch single issue details when selected
  const handleSelectIssue = async (issue: Issue) => {
    setSelectedIssue(issue);
    try {
      const res = await fetch(`/api/v1/issues/${issue.id}`).then(r => r.json());
      if (res.comments) setSelectedIssueComments(res.comments);
      if (res.activity) setSelectedIssueActivity(res.activity);
      if (res.attachments) setSelectedIssueAttachments(res.attachments);
    } catch (err) {
      console.error('Failed to fetch issue details:', err);
    }
  };

  // Create Issue
  const handleCreateIssue = async (issueData: {
    summary: string;
    description: string;
    type: IssueType;
    priority: IssuePriority;
    storyPoints: number;
    assigneeId?: string;
    epicId?: string;
    sprintId?: string;
    projectId: string;
    labels?: string[];
    components?: string[];
  }) => {
    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      const res = await fetch('/api/v1/issues', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(issueData)
      }).then(r => r.json());

      if (res.issue) {
        setIssues(prev => [res.issue, ...prev]);
        return true;
      }
    } catch (err) {
      console.error('Failed to create issue:', err);
    }
    return false;
  };

  // Update Issue Status
  const handleUpdateIssueStatus = async (issueId: string, newStatus: IssueStatus) => {
    setIssues(prev =>
      prev.map(i => (i.id === issueId ? { ...i, status: newStatus, updatedAt: new Date().toISOString() } : i))
    );
    if (selectedIssue && selectedIssue.id === issueId) {
      setSelectedIssue(prev => prev ? { ...prev, status: newStatus } : null);
    }

    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      await fetch(`/api/v1/issues/${issueId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
    } catch (err) {
      console.error('Failed to update issue status:', err);
    }
  };

  // Update Issue Details
  const handleUpdateIssue = async (issueId: string, updates: Partial<Issue>) => {
    setIssues(prev => prev.map(i => (i.id === issueId ? { ...i, ...updates } : i)));
    if (selectedIssue && selectedIssue.id === issueId) {
      setSelectedIssue(prev => prev ? { ...prev, ...updates } : null);
    }

    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      await fetch(`/api/v1/issues/${issueId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(updates)
      });
    } catch (err) {
      console.error('Failed to update issue:', err);
    }
  };

  // Update Issue Sprint
  const handleUpdateIssueSprint = async (issueId: string, sprintId: string | undefined) => {
    setIssues(prev => prev.map(i => (i.id === issueId ? { ...i, sprintId } : i)));

    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      await fetch(`/api/v1/issues/${issueId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ sprintId: sprintId || null })
      });
    } catch (err) {
      console.error('Failed to update sprint:', err);
    }
  };

  // Add Comment
  const handleAddComment = async (issueId: string, content: string) => {
    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      const res = await fetch(`/api/v1/issues/${issueId}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ content })
      }).then(r => r.json());

      if (res.comment) {
        setSelectedIssueComments(prev => [...prev, res.comment]);
      }
    } catch (err) {
      console.error('Failed to add comment:', err);
    }
  };

  // Add Attachment
  const handleAddAttachment = async (issueId: string, fileName: string, fileUrl: string) => {
    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      const res = await fetch(`/api/v1/issues/${issueId}/attachments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ fileName, url: fileUrl })
      }).then(r => r.json());

      if (res.attachment) {
        setSelectedIssueAttachments(prev => [...prev, res.attachment]);
      }
    } catch (err) {
      console.error('Failed to add attachment:', err);
    }
  };

  // Delete Issue
  const handleDeleteIssue = async (issueId: string) => {
    setIssues(prev => prev.filter(i => i.id !== issueId));
    setSelectedIssue(null);

    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      await fetch(`/api/v1/issues/${issueId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
    } catch (err) {
      console.error('Failed to delete issue:', err);
    }
  };

  // Create Sprint
  const handleCreateSprint = async () => {
    if (!currentProject) return;
    const name = prompt('Sprint Name (e.g. Sprint 1):', `Sprint ${sprints.length + 1}`);
    if (!name) return;

    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      const res = await fetch('/api/v1/sprints', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name,
          goal: 'Sprint objective & deliverables',
          projectId: currentProject.id
        })
      }).then(r => r.json());

      if (res.sprint) {
        setSprints(prev => [...prev, res.sprint]);
      }
    } catch (err) {
      console.error('Failed to create sprint:', err);
    }
  };

  // Create Epic
  const handleCreateEpic = async () => {
    if (!currentProject) return;
    const summary = prompt('Epic Summary:', 'Feature Objective');
    if (!summary) return;

    try {
      const token = localStorage.getItem('vectr_auth_token') || `token-${currentUser?.id}`;
      const res = await fetch('/api/v1/epics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          summary,
          description: 'Epic goals and milestones',
          color: '#36B37E',
          projectId: currentProject.id
        })
      }).then(r => r.json());

      if (res.epic) {
        setEpics(prev => [...prev, res.epic]);
      }
    } catch (err) {
      console.error('Failed to create epic:', err);
    }
  };

  const displayIssues = searchIssues(issues, searchQuery, users, currentUser?.id);

  // Render Authentication Page if not logged in
  if (!isAuthenticated) {
    return (
      <AuthPage
        onLoginSuccess={handleLoginSuccess}
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleDarkMode}
      />
    );
  }

  // Loading Screen
  if (loading) {
    return (
      <div className={`h-screen w-screen flex flex-col items-center justify-center text-white space-y-4 ${isDarkMode ? 'bg-[#09090B]' : 'bg-[#0747A6]'}`}>
        <div className={`w-12 h-12 border-4 rounded-full animate-spin ${isDarkMode ? 'border-[#CCFF00] border-t-transparent' : 'border-white border-t-transparent'}`} />
        <p className={`font-semibold text-sm tracking-wide ${isDarkMode ? 'text-[#CCFF00]' : 'text-white'}`}>Loading Vectr. Workspace...</p>
      </div>
    );
  }

  // Authenticated state with Current User
  return (
    <div className={`min-h-screen flex flex-col font-sans antialiased transition-colors duration-200 ${
      isDarkMode ? 'bg-[#09090B] text-zinc-100' : 'bg-white text-slate-900'
    }`}>
      {/* Top Header */}
      <Header
        currentProject={currentProject}
        projects={projects}
        onSelectProject={setCurrentProject}
        currentUser={currentUser || {
          id: 'user-guest',
          name: 'Guest Developer',
          email: 'guest@vectr.dev',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
          role: 'DEVELOPER',
          department: 'Engineering'
        }}
        users={users}
        onSelectUser={setCurrentUser}
        activeView={activeView}
        setActiveView={setActiveView}
        onOpenCreateIssue={() => setIsCreateModalOpen(true)}
        onOpenCreateProject={() => setIsCreateProjectModalOpen(true)}
        onLogout={handleLogout}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleDarkMode}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={toggleSidebar}
      />

      <div className="flex-1 flex overflow-hidden relative">
        {/* Mobile/Tablet Backdrop Overlay when Sidebar is open */}
        {isSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden transition-opacity"
            onClick={() => setIsSidebarOpen(false)}
            aria-label="Close Sidebar"
          />
        )}

        {/* Responsive Sidebar Drawer */}
        {isSidebarOpen && (
          <div className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] h-full shadow-2xl lg:static lg:z-auto lg:w-64 lg:shadow-none shrink-0 transition-all duration-200">
            <Sidebar
              currentProject={currentProject}
              activeView={activeView}
              setActiveView={setActiveView}
              isDarkMode={isDarkMode}
              onCloseSidebar={() => setIsSidebarOpen(false)}
            />
          </div>
        )}

        {/* Main Workspace View */}
        <main className={`flex-1 flex flex-col min-w-0 overflow-hidden ${isDarkMode ? 'bg-[#09090B]' : 'bg-[#FAFAFA]'}`}>
          {!currentProject ? (
            /* Fresh Empty Workspace State when User has no Projects */
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center max-w-xl mx-auto space-y-6">
              <div className={`p-4 rounded-3xl shadow-xl border ${
                isDarkMode ? 'bg-[#141416] border-[#2A2A30] text-[#CCFF00]' : 'bg-white border-zinc-200 text-zinc-900'
              }`}>
                <FolderPlus className="w-12 h-12 stroke-[1.5]" />
              </div>

              <div className="space-y-2">
                <h2 className={`text-2xl font-black tracking-tight ${isDarkMode ? 'text-white' : 'text-zinc-900'}`}>
                  Welcome to Your Fresh Workspace
                </h2>
                <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-zinc-400' : 'text-zinc-600'}`}>
                  You don't have any projects yet. Create your first project to start tracking issues, organizing sprints, and managing your agile workflow.
                </p>
              </div>

              <button
                onClick={() => setIsCreateProjectModalOpen(true)}
                className={`px-6 py-3 rounded-xl font-bold text-sm shadow-lg flex items-center gap-2.5 transition transform hover:scale-105 active:scale-95 ${
                  isDarkMode 
                    ? 'bg-[#CCFF00] hover:bg-[#B8E600] text-black shadow-[#CCFF00]/10' 
                    : 'bg-zinc-900 hover:bg-zinc-800 text-white shadow-zinc-900/20'
                }`}
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Create Your First Project</span>
              </button>
            </div>
          ) : (
            <>
              {activeView === 'board' && (
                <BoardView
                  issues={displayIssues}
                  users={users}
                  epics={epics}
                  sprints={sprints}
                  currentUser={currentUser || users[0]}
                  onSelectIssue={handleSelectIssue}
                  onUpdateIssueStatus={handleUpdateIssueStatus}
                  onOpenCreateIssue={() => setIsCreateModalOpen(true)}
                />
              )}

              {activeView === 'backlog' && (
                <BacklogView
                  issues={displayIssues}
                  projectIssues={issues}
                  sprints={sprints}
                  epics={epics}
                  users={users}
                  onSelectIssue={handleSelectIssue}
                  onUpdateIssueSprint={handleUpdateIssueSprint}
                  onOpenCreateIssue={() => setIsCreateModalOpen(true)}
                  onCreateSprint={handleCreateSprint}
                />
              )}

              {activeView === 'epics' && (
                <EpicsView
                  epics={epics}
                  issues={displayIssues}
                  currentProject={currentProject}
                  onSelectIssue={handleSelectIssue}
                  onCreateEpic={handleCreateEpic}
                />
              )}

              {activeView === 'analytics' && <AnalyticsView />}

              {activeView === 'api-docs' && <SwaggerExplorer />}

              {activeView === 'architecture' && <ArchitectureHub />}
            </>
          )}
        </main>
      </div>

      {/* Issue Detail Modal */}
      {selectedIssue && (
        <IssueDetailModal
          issue={selectedIssue}
          comments={selectedIssueComments}
          activity={selectedIssueActivity}
          attachments={selectedIssueAttachments}
          users={users}
          epics={epics}
          sprints={sprints}
          currentUser={currentUser || users[0]}
          onClose={() => setSelectedIssue(null)}
          onUpdateIssue={handleUpdateIssue}
          onAddComment={handleAddComment}
          onAddAttachment={handleAddAttachment}
          onDuplicate={() => {
            setDuplicateSource(selectedIssue);
            setSelectedIssue(null);
            setIsCreateModalOpen(true);
          }}
          onDeleteIssue={handleDeleteIssue}
        />
      )}

      {/* Create Issue Modal */}
      {isCreateModalOpen && currentProject && (
        <CreateIssueModal
          currentProject={currentProject}
          users={users}
          epics={epics}
          sprints={sprints}
          source={duplicateSource}
          onClose={() => {
            setDuplicateSource(undefined);
            setIsCreateModalOpen(false);
          }}
          onCreateIssue={handleCreateIssue}
        />
      )}

      {/* Create Project Modal */}
      <CreateProjectModal
        isOpen={isCreateProjectModalOpen}
        onClose={() => setIsCreateProjectModalOpen(false)}
        onCreateProject={handleCreateProject}
        isDarkMode={isDarkMode}
      />
    </div>
  );
}
