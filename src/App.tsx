import React, { useEffect, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { api } from './api';
import { searchIssues } from './issueSearch';
import { projectStats } from './stats';
import { Header } from './components/Header';
import { Sidebar, type View } from './components/Sidebar';
import { BoardView } from './components/BoardView';
import { BacklogView } from './components/BacklogView';
import { EpicsView } from './components/EpicsView';
import { AnalyticsView } from './components/AnalyticsView';
import { SwaggerExplorer } from './components/SwaggerExplorer';
import { ArchitectureHub } from './components/ArchitectureHub';
import { IssueDetailModal } from './components/IssueDetailModal';
import { CreateIssueModal } from './components/CreateIssueModal';
import { CreateProjectModal } from './components/CreateProjectModal';
import { AuthPage, type AccountLink, type Session } from './components/AuthPage';
import { MembersView } from './components/MembersView';
import { Dialog } from './components/Dialog';
import type { Project, User, Issue, Epic, Sprint, Comment, ActivityLog, Attachment } from './types';

type Workspace = { users: User[]; issues: Issue[]; epics: Epic[]; sprints: Sprint[] };
type Detail = { issue: Issue; activity: ActivityLog[]; comments: Comment[]; attachments: Attachment[] };
const desktop = window.matchMedia('(min-width: 1024px)');
const invitation = () => new URLSearchParams(location.hash.slice(1)).get('invite');

function accountLink(): AccountLink | undefined {
  const params = new URLSearchParams(location.hash.slice(1));
  for (const kind of ['verify', 'reset'] as const) {
    if (params.has(kind)) return { kind, token: params.get(kind) };
  }
}

export default function App() {
  const [dark, setDark] = useState(() => localStorage.getItem('vectr_theme') === 'dark');
  const [session, setSession] = useState<Session>({ user: null, mailMode: 'off' });
  const { user, mailMode } = session;
  const [link, setLink] = useState(accountLink);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');
  const [invite, setInvite] = useState(invitation);
  const toggleTheme = () => setDark(!dark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('switching-theme');
    root.classList.toggle('dark', dark);
    // Apply foreground and background together, including controls with hover transitions.
    root.getBoundingClientRect();
    root.classList.remove('switching-theme');
    localStorage.setItem('vectr_theme', dark ? 'dark' : 'light');
  }, [dark]);
  useEffect(() => {
    localStorage.removeItem('vectr_user');
    localStorage.removeItem('vectr_auth_token');
    let cancelled = false;
    api<Session>('/auth/session').then(data => { if (!cancelled) setSession(data); })
      .catch(err => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setChecking(false); });
    const changed = () => { setInvite(invitation()); setLink(accountLink()); };
    window.addEventListener('hashchange', changed);
    return () => { cancelled = true; window.removeEventListener('hashchange', changed); };
  }, []);
  useEffect(() => {
    // Keep the link in memory only, away from browser history and subsequent requests.
    if (link) history.replaceState(null, '', location.pathname);
  }, [link]);
  useEffect(() => {
    if (!user || user.emailVerified || mailMode === 'off' || link) return;
    let cancelled = false;
    const refresh = () => {
      api<Session>('/auth/session').then(data => {
        if (!cancelled && (!data.user || data.user.emailVerified)) setSession(data);
      }).catch(() => {});
    };
    window.addEventListener('focus', refresh);
    return () => { cancelled = true; window.removeEventListener('focus', refresh); };
  }, [user, link, mailMode]);
  const signedOut = (message = '') => { setError(message); setSession({ user: null, mailMode }); };
  if (checking) return <div className="p-8">Loading Vectr…</div>;
  if (!user || link || (mailMode !== 'off' && !user.emailVerified)) {
    return <AuthPage key={(user?.id ?? 'guest') + (link?.kind ?? '')} isDarkMode={dark}
      onToggleDarkMode={toggleTheme} invited={!!invite} session={session} link={link} message={error}
      dismissLink={() => setLink(undefined)} signedOut={signedOut}
      onSession={next => { setError(''); setSession(next); }}/>;
  }
  return <WorkspacePage key={user.id} user={user} dark={dark} toggleTheme={toggleTheme} invite={invite}
    dismissInvite={() => { history.replaceState(null, '', '/'); setInvite(null); }}
    signedOut={signedOut}/>;
}

function WorkspacePage({ user, dark, toggleTheme, invite, dismissInvite, signedOut }: {
  user: Session['user']; dark: boolean; toggleTheme: () => void; invite: string | null;
  dismissInvite: () => void; signedOut: (message?: string) => void;
}) {
  const [projects, setProjects] = useState<Project[]>();
  const [project, setProject] = useState<Project>();
  const [data, setData] = useState<Workspace>();
  const [view, setView] = useState<View>('board');
  const [sidebar, setSidebar] = useState(desktop.matches);
  const [query, search] = useState('');
  const [error, setError] = useState('');
  const [modal, setModal] = useState<'issue' | 'project' | 'sprint' | 'epic'>();
  const [source, setSource] = useState<Issue>();
  const [boardSprint, setBoardSprint] = useState('');
  const [detail, setDetail] = useState<Detail>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const generation = useRef(0);
  const [created, setCreated] = useState('');
  const projectKey = 'vectr_project_' + user.id;

  function close() {
    setDetail(undefined);
    setSource(undefined);
    setModal(undefined);
    setMessage('');
  }
  function navigate(next: View) {
    setView(next);
    search('');
    if (!desktop.matches) setSidebar(false);
  }
  function select(next?: Project) {
    generation.current++;
    setProject(next);
    setBoardSprint('');
    if (next) localStorage.setItem(projectKey, next.id);
    setData(undefined);
    setError('');
    navigate('board');
    close();
  }
  function failure(err: Error & { status?: number }) {
    if (err.status === 401) signedOut('Your session expired. Please sign in again.');
    else setError(err.message);
  }
  async function loadProjects() {
    try {
      const result = await api<{ projects: Project[] }>('/projects');
      setProjects(result.projects);
      select(result.projects.find(p => p.id === localStorage.getItem(projectKey)) || result.projects[0]);
    } catch (err) { failure(err); }
  }
  async function refresh() {
    if (!project) return;
    const request = ++generation.current;
    try {
      const result = await api<Workspace>('/workspace?projectId=' + project.id);
      if (request === generation.current) { setData(result); setError(''); }
    } catch (err) {
      if (request !== generation.current) return;
      if (err.status === 404) { select(); await loadProjects(); }
      else failure(err);
    }
  }
  useEffect(() => {
    loadProjects();
    const resize = () => setSidebar(desktop.matches);
    desktop.addEventListener('change', resize);
    return () => desktop.removeEventListener('change', resize);
  }, []);
  useEffect(() => {
    if (!project) return;
    refresh();
    const poll = () => { if (!document.hidden) refresh(); };
    const timer = setInterval(poll, 30000);
    window.addEventListener('focus', poll);
    return () => { clearInterval(timer); window.removeEventListener('focus', poll); };
  }, [project]);
  async function perform(action: () => Promise<void>) {
    if (busy) return false;
    setBusy(true);
    setMessage('');
    try { await action(); return true; }
    catch (err) {
      if (err.status === 401) failure(err);
      else setMessage(err.message);
      return false;
    } finally { setBusy(false); }
  }
  function addProject(next: Project) {
    setProjects(prev => [...(prev || []).filter(p => p.id !== next.id), next]);
    select(next);
  }
  const openProject = () => { if (!desktop.matches) setSidebar(false); setModal('project'); };
  const openIssue = () => setModal('issue');
  async function selectIssue(issue: Issue) {
    const request = ++generation.current;
    await perform(async () => {
      const result = await api<Detail>('/issues/' + issue.id);
      if (request === generation.current) setDetail(result);
    });
  }
  async function update(id: string, changes: Partial<Issue>) {
    return perform(async () => {
      const { issue } = await api<{ issue: Issue }>('/issues/' + id, changes, 'PATCH');
      generation.current++;
      setData(prev => prev && ({ ...prev, issues: prev.issues.map(i => i.id === id ? issue : i) }));
      if (detail?.issue.id === id) {
        setDetail(prev => prev && ({ ...prev, issue }));
        const result = await api<Detail>('/issues/' + id);
        setDetail(prev => prev?.issue.id === id ? result : prev);
      }
    });
  }
  const { issues = [], sprints = [], users = [], epics = [] } = data || {};
  const targetSprint = view !== 'board' ? undefined : boardSprint === 'none' ? 'board'
    : sprints.find(s => s.id === boardSprint && s.status !== 'CLOSED')?.id;
  useEffect(() => {
    document.title = project ? project.name + ' | Vectr' : 'Vectr';
    return () => { document.title = 'Vectr'; };
  }, [project]);
  const visible = searchIssues(issues, query, users, user.id);
  const searchable = view === 'board' || view === 'backlog';
  const showError = error || (!modal && !detail && !invite && message);
  return <div className="workspace flex h-dvh flex-col overflow-hidden">
    <Header {...{ user, dark, toggleTheme, project, sidebar, query, search, searchable, select }}
      projects={projects || []} createIssue={openIssue} createProject={openProject}
      toggleSidebar={() => setSidebar(!sidebar)}
      logout={async () => {
        try { await api('/auth/logout', {}); signedOut(); } catch (err) { failure(err); }
      }}/>
    {showError && <div role="alert" className="notice flex items-center justify-between gap-2">
      {showError}
      {error && <button className="underline" onClick={project ? refresh : loadProjects}>Retry</button>}
      <button aria-label="Dismiss" onClick={() => { setError(''); setMessage(''); }}><X size={18}/></button>
    </div>}
    <div className="relative flex min-h-0 flex-1">
      {project && sidebar && <>
        <button aria-label="Close sidebar" className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setSidebar(false)}/>
        <div className="side-slot">
          <Sidebar {...{ project, view, navigate }} close={() => setSidebar(false)} createProject={openProject}/>
        </div>
      </>}
      <main className="min-w-0 flex-1 overflow-y-auto" key={project?.id}>
        {!projects || (project && !data) ? <p className="p-8">{error ? 'Workspace unavailable.' : 'Loading workspace…'}</p> :
          !project ? <div className="first-project">
            <h1>Create your first project</h1>
            <p>Start a private board to track your work. Invite teammates from Members when you’re ready.</p>
            <button className="primary" onClick={openProject}><Plus size={16}/>Create project</button>
          </div> : <>
            {view === 'board' && <BoardView key={created} project={project} sprint={boardSprint} setSprint={setBoardSprint} projectIssues={issues} issues={visible} searching={!!query.trim()} {...{ users, epics, sprints }} currentUser={user}
              onSelectIssue={selectIssue} onUpdateIssueStatus={(id, status) => update(id, { status })}
              onOpenCreateIssue={openIssue} showBacklog={() => setView('backlog')} />}
            {view === 'backlog' && <BacklogView issues={visible} projectIssues={issues} {...{ sprints, epics, users }}
              onSelectIssue={selectIssue} onUpdateIssueSprint={(id, sprintId) => update(id, { sprintId: sprintId || null })}
              onOpenCreateIssue={openIssue} onCreateSprint={() => setModal('sprint')}
              onSprintStatus={(id, status) => perform(async () => { await api('/sprints/' + id, { status }, 'PATCH'); await refresh(); })}/>}
            {view === 'epics' && <EpicsView {...{ epics, issues }} currentProject={project} onSelectIssue={selectIssue} onCreateEpic={() => setModal('epic')}/>}
            {view === 'analytics' && <AnalyticsView stats={projectStats(issues, sprints)} />}
            {view === 'members' && <MembersView {...{ project, user, users, refresh }} />}
            {view === 'api-docs' && <SwaggerExplorer projectId={project.id}/>}
            {view === 'architecture' && <ArchitectureHub/>}
          </>}
      </main>
    </div>

    {invite && projects && !detail && !modal && <Dialog title="Project invitation" onClose={() => { dismissInvite(); close(); }} busy={busy}>
      <div className="panel w-full max-w-md space-y-4 p-6">
        <h2 className="text-lg font-bold">Join this project?</h2>
        <p className="text-sm">You’re signed in as {user.email}. Your name will be visible to project members.</p>
        {message && <p className="notice" role="alert">{message}</p>}
        <div className="flex justify-end gap-2">
          <button className="secondary" disabled={busy} onClick={() => { dismissInvite(); close(); }}>Cancel</button>
          <button className="primary" disabled={busy} onClick={() => perform(async () => {
            const result = await api<{ project: Project }>('/join', { token: invite });
            dismissInvite();
            addProject(result.project);
          })}>Join project</button>
        </div>
      </div>
    </Dialog>}
    {modal === 'project' && <CreateProjectModal isOpen onClose={close} errorMessage={message}
      onCreateProject={input => perform(async () => addProject((await api<{project: Project}>('/projects', input)).project))}/>}
    {modal === 'issue' && project && <CreateIssueModal currentProject={project} {...{ users, epics, source }} initialSprint={targetSprint}
      sprints={sprints.filter(s => s.status !== 'CLOSED')} destination={view === 'backlog' ? 'backlog' : 'board'}
      errorMessage={message} onClose={close} onCreateIssue={input => perform(async () => {
        const { issue } = await api<{issue: Issue}>('/issues', input);
        generation.current++;
        setCreated(issue.id);
        if (boardSprint && (issue.sprintId || 'none') !== boardSprint) setBoardSprint('');
        setData(prev => ({ ...prev, issues: [...prev.issues, issue] }));
        navigate(issue.status === 'BACKLOG' ? 'backlog' : 'board');
      })}/>}
    {(modal === 'sprint' || modal === 'epic') && project && <Dialog title={'Create ' + modal} onClose={close} busy={busy}>
      <form className="panel w-full max-w-md space-y-4 p-6 text-sm" onSubmit={event => {
        event.preventDefault();
        const inputs = Object.fromEntries(new FormData(event.currentTarget));
        perform(async () => {
          await api('/' + modal + 's', { ...inputs, projectId: project.id });
          close();
          await refresh();
        });
      }}>
        <h2 className="text-lg font-bold">Create {modal}</h2>
        {message && <p className="notice" role="alert">{message}</p>}
        <label className="block">Name<input data-focus required className="field mt-1" maxLength={120}
          name={modal === 'sprint' ? 'name' : 'summary'} defaultValue={modal === 'sprint' ? 'Sprint ' + (sprints.length + 1) : ''}/></label>
        <label className="block">Goal (optional)<textarea className="field mt-1" maxLength={4000} name={modal === 'sprint' ? 'goal' : 'description'}/></label>
        <div className="flex justify-end gap-2">
          <button type="button" className="secondary" disabled={busy} onClick={close}>Cancel</button>
          <button className="primary" disabled={busy}>Create {modal}</button>
        </div>
      </form>
    </Dialog>}
    {detail && <IssueDetailModal {...detail} {...{ users, epics, sprints, busy }} error={message} currentUser={user}
      onClose={close} onUpdateIssue={update}
      onAddComment={(id, content) => perform(async () => {
        const { comment } = await api<{comment: Comment}>('/issues/' + id + '/comments', { content });
        setDetail(prev => ({ ...prev, comments: [...prev.comments, comment] }));
      })}
      onAddAttachment={(id, url) => perform(async () => {
        const { attachment } = await api<{attachment: Attachment}>('/issues/' + id + '/attachments', { url });
        setDetail(prev => ({ ...prev, attachments: [...prev.attachments, attachment] }));
      })}
      onDuplicate={() => { close(); setSource(detail.issue); openIssue(); }}
      onDeleteIssue={id => perform(async () => {
        await api('/issues/' + id, {}, 'DELETE');
        generation.current++;
        setData(prev => ({ ...prev, issues: prev.issues.filter(i => i.id !== id) }));
        close();
      })}/>}
  </div>;
}
