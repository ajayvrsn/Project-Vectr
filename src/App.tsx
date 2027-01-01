import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { api } from './api';
import { isDemo, readPreference, savePreference } from './environment';
import { demoUser } from './demo/identity';
import { DemoBar } from './components/DemoBar';
import { searchIssues } from './issueSearch';
import { clearIssueLink, issueUrl, linkedIssue } from './issueLinks';
import { projectStats } from './stats';
import { Header } from './components/Header';
import { Sidebar, type View } from './components/Sidebar';
import { BoardView } from './components/BoardView';
import { MyWorkView } from './components/MyWorkView';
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
import { TrashView } from './components/TrashView';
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
  const [dark, setDark] = useState(() => readPreference('vectr_theme') === 'dark');
  const toggleTheme = () => setDark(!dark);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('switching-theme');
    root.classList.toggle('dark', dark);
    // Apply foreground and background together, including controls with hover transitions.
    root.getBoundingClientRect();
    root.classList.remove('switching-theme');
    savePreference('vectr_theme', dark ? 'dark' : 'light');
  }, [dark]);

  if (isDemo) return <WorkspacePage user={demoUser} dark={dark} toggleTheme={toggleTheme}/>;
  return <AccountApp dark={dark} toggleTheme={toggleTheme}/>;
}

function AccountApp({ dark, toggleTheme }: { dark: boolean; toggleTheme: () => void }) {
  const [session, setSession] = useState<Session>({ user: null, mailMode: 'off', privateBeta: false });
  const { user, mailMode, privateBeta } = session;
  const [link, setLink] = useState(accountLink);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState('');
  const [invite, setInvite] = useState(invitation);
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
  const signedOut = (message = '') => { setError(message); setSession({ ...session, user: null }); };
  if (checking) return <div className="p-8">Loading Vectr…</div>;
  if (!user || link || (mailMode !== 'off' && !user.emailVerified)) {
    return <AuthPage key={(user?.id ?? 'guest') + (link?.kind ?? '')} isDarkMode={dark}
      onToggleDarkMode={toggleTheme} invited={!!invite} session={session} link={link} message={error}
      dismissLink={() => setLink(undefined)} signedOut={signedOut}
      onSession={next => { setError(''); setSession(next); }}/>;
  }
  return <WorkspacePage key={user.id} user={user} privateBeta={privateBeta} dark={dark} toggleTheme={toggleTheme} invite={invite}
    dismissInvite={() => { history.replaceState(null, '', '/'); setInvite(null); }}
    signedOut={signedOut}/>;
}

function WorkspacePage({ user, privateBeta = false, dark, toggleTheme, invite, dismissInvite, signedOut }: {
  user: Session['user']; privateBeta?: boolean; dark: boolean; toggleTheme: () => void; invite?: string | null;
  dismissInvite?: () => void; signedOut?: (message?: string) => void;
}) {
  const [projects, setProjects] = useState<Project[]>();
  const [project, setProject] = useState<Project>();
  const [data, setData] = useState<Workspace>();
  const [view, setView] = useState<View>('board');
  const personal = view === 'my-work';
  const [assigned, setAssigned] = useState<Issue[]>();
  const [sidebar, setSidebar] = useState(desktop.matches);
  const [query, search] = useState('');
  const [error, setError] = useState('');
  const [modal, setModal] = useState<'issue' | 'project' | 'sprint' | 'epic'>();
  const [source, setSource] = useState<Issue>();
  const [sprintFilter, setBoardSprint] = useState<string>();
  const [detail, setDetail] = useState<Detail>();
  const [pendingHash, setPendingHash] = useState(() => isDemo ? null : location.hash);
  const [otherProject, setOtherProject] = useState<{ project: Project; data: Workspace }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const generation = useRef(0);
  const navigation = useRef(0);
  const [created, setCreated] = useState('');
  const projectKey = 'vectr_project_' + user.id;
  const setupKey = 'vectr_setup_' + user.id;
  const [setupProject, setSetupProject] = useState(() => readPreference(setupKey));

  function dismissSetup() {
    savePreference(setupKey, '');
    setSetupProject('');
  }

  function close() {
    if (!isDemo && detail && linkedIssue(location.hash) === detail.issue.key) clearIssueLink();
    setDetail(undefined);
    setOtherProject(undefined);
    setSource(undefined);
    setModal(undefined);
    setMessage('');
  }
  function navigate(next: View) {
    navigation.current++;
    if (next !== 'my-work') setAssigned(undefined);
    setView(next);
    search('');
    if (!desktop.matches) setSidebar(false);
  }
  function select(next?: Project) {
    generation.current++;
    setProject(next);
    setBoardSprint(undefined);
    if (next) savePreference(projectKey, next.id);
    setData(undefined);
    setError('');
    navigate('board');
    close();
  }
  function failure(err: Error & { status?: number }) {
    if (err.status === 401 && signedOut) signedOut('Your session expired. Please sign in again.');
    else setError(err.message);
  }
  async function loadProjects() {
    // A late startup response must not reset navigation to a linked issue.
    const page = navigation.current;
    try {
      const result = await api<{ projects: Project[] }>('/projects');
      if (page !== navigation.current) return;
      setProjects(result.projects);
      select(result.projects.find(p => p.id === readPreference(projectKey)) || result.projects[0]);
    } catch (err) { if (page === navigation.current) failure(err); }
  }
  async function refresh() {
    if (!project) return;
    const request = ++generation.current;
    try {
      const [workspace, memberships, mine] = await Promise.all([
        api<Workspace>('/workspace?projectId=' + project.id),
        personal ? api<{ projects: Project[] }>('/projects') : undefined,
        personal ? api<{ issues: Issue[] }>('/issues?assigneeId=' + encodeURIComponent(user.id)) : undefined
      ]);
      if (request !== generation.current) return;
      setData(workspace);
      if (memberships) setProjects(memberships.projects);
      if (mine) setAssigned(mine.issues);
      setError('');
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
    if (isDemo) return;
    const changed = () => setPendingHash(location.hash);
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);

  // Handle a pasted link after sign-in, plus browser Back and Forward. Wait for
  // pending edits to finish before replacing the active drawer.
  useEffect(() => {
    if (pendingHash === null || !projects || busy || modal || isDemo) return;
    setPendingHash(null);
    if (pendingHash !== location.hash) return;
    const key = linkedIssue(pendingHash);
    if (detail && key !== detail.issue.key) close();
    if (key === null || invite || key === detail?.issue.key) return;
    const page = navigation.current;
    const current = () => page === navigation.current && location.hash === pendingHash;
    perform(async () => {
      const unavailable = () => {
        clearIssueLink();
        throw new Error('Issue unavailable. Check the link or ask the project owner for access.');
      };
      if (!key) return unavailable();
      let result: Detail;
      try {
        result = await api<Detail>('/issues/' + key);
      } catch (err) {
        if (!current()) return;
        if (err.status === 404) return unavailable();
        throw err;
      }
      if (!current()) return;
      const owner = projects.find(p => p.id === result.issue.projectId);
      if (!owner) return unavailable();
      if (owner.id !== project?.id) select(owner);
      setDetail(result);
    });
  }, [pendingHash, projects, busy, modal, invite]);
  useEffect(() => {
    if (!project) return;
    refresh();
    if (isDemo) return;
    const poll = () => { if (!document.hidden) refresh(); };
    const timer = setInterval(poll, 30000);
    window.addEventListener('focus', poll);
    return () => { generation.current++; clearInterval(timer); window.removeEventListener('focus', poll); };
  }, [project, personal]);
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
    await perform(async () => {
      const page = navigation.current;
      const hash = location.hash;
      const owner = projects.find(p => p.id === issue.projectId);
      if (!owner) throw new Error('This project is no longer available.');
      const [result, workspace] = await Promise.all([
        api<Detail>('/issues/' + issue.id),
        owner.id !== project.id ? api<Workspace>('/workspace?projectId=' + owner.id) : undefined
      ]);
      if (page !== navigation.current || hash !== location.hash) return;
      if (workspace) setOtherProject({ project: owner, data: workspace });
      if (!isDemo) history.pushState({ issue: true }, '', issueUrl(result.issue.key));
      setDetail(result);
    });
  }
  async function update(id: string, changes: Partial<Issue>) {
    return perform(async () => {
      const page = navigation.current;
      const { issue } = await api<{ issue: Issue }>('/issues/' + id, changes, 'PATCH');
      if (page === navigation.current) generation.current++;
      setData(prev => prev && ({ ...prev, issues: prev.issues.map(i => i.id === id ? issue : i) }));
      setAssigned(prev => {
        if (!prev) return prev;
        const rest = prev.filter(i => i.id !== id);
        return issue.assigneeId === user.id ? [...rest, issue] : rest;
      });
      if (detail?.issue.id === id) {
        setDetail(prev => prev && ({ ...prev, issue }));
        const result = await api<Detail>('/issues/' + id);
        setDetail(prev => prev?.issue.id === id ? result : prev);
      }
    });
  }
  const { issues = [], sprints = [], users = [], epics = [] } = data || {};
  const inSetup = !!setupProject && project?.id === setupProject;
  const progressed = inSetup && issues.some(issue => issue.status !== 'BACKLOG' && issue.status !== 'SELECTED');
  useEffect(() => {
    if (progressed) dismissSetup();
  }, [progressed]);
  const activeSprint = isDemo && sprints.find(s => s.status === 'ACTIVE');
  const boardSprint = sprintFilter ?? (activeSprint ? activeSprint.id : '');
  const editorProject = otherProject?.project ?? project;
  const editor = otherProject?.data ?? data;
  const targetSprint = view !== 'board' ? undefined : boardSprint === 'none' ? 'board'
    : sprints.find(s => s.id === boardSprint && s.status !== 'CLOSED')?.id;
  useEffect(() => {
    document.title = (personal ? 'My Work | Vectr' : project ? project.name + ' | Vectr' : 'Vectr') + (isDemo ? ' demo' : '');
    return () => { document.title = 'Vectr'; };
  }, [project, personal]);
  const visible = searchIssues(personal ? assigned ?? [] : issues, query, personal ? [user] : users, user.id);
  const searchable = personal || view === 'board' || view === 'backlog';
  const showError = error || (!modal && !detail && !invite && message);
  return <div className="workspace flex h-dvh flex-col overflow-hidden">
    {isDemo && <DemoBar projectKey={projectKey}/>}
    <Header {...{ user, dark, toggleTheme, project, sidebar, query, search, searchable, select }}
      projects={projects || []} createIssue={openIssue} createProject={openProject} navigate={navigate} selectIssue={selectIssue}
      toggleSidebar={() => setSidebar(!sidebar)}
      logout={isDemo ? undefined : async () => {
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
            <span className="welcome-name">Welcome to Vectr, {user.name.trim().split(/\s+/)[0]}</span>
            <h1>Create your first project</h1>
            <p>Start with a private board for your tasks and bugs. You can invite teammates from Members whenever you’re ready.</p>
            <button className="primary" onClick={openProject}>Create project<ArrowRight size={18}/></button>
          </div> : <>
            {personal && (assigned ?
              <MyWorkView issues={visible} assigned={assigned} projects={projects} busy={busy}
                searching={!!query.trim()} clearSearch={() => search('')} onSelectIssue={selectIssue}
                onSelectProject={p => p.id === project.id ? navigate('board') : select(p)}
                onUpdateIssueStatus={(id, status) => update(id, { status })} onCreate={openIssue}/>
              : <p className="p-8" role="status">{error ? 'My Work unavailable.' : 'Loading My Work…'}</p>)}
            {view === 'board' && <BoardView key={created} project={project} sprint={boardSprint} setSprint={setBoardSprint} projectIssues={issues} issues={visible} searching={!!query.trim()} {...{ users, epics, sprints }} currentUser={user}
              dismissSetup={inSetup && !progressed ? dismissSetup : undefined} clearSearch={() => search('')}
              onSelectIssue={selectIssue} onUpdateIssueStatus={(id, status) => update(id, { status })}
              onOpenCreateIssue={openIssue} showBacklog={() => setView('backlog')} />}
            {view === 'backlog' && <BacklogView issues={visible} projectIssues={issues} {...{ sprints, epics, users }}
              onSelectIssue={selectIssue} onUpdateIssueSprint={(id, sprintId) => update(id, { sprintId: sprintId || null })}
              onOpenCreateIssue={openIssue} onCreateSprint={() => setModal('sprint')}
              onSprintStatus={(id, status) => perform(async () => { await api('/sprints/' + id, { status }, 'PATCH'); await refresh(); })}/>}
            {view === 'epics' && <EpicsView {...{ epics, issues }} currentProject={project} onSelectIssue={selectIssue} onCreateEpic={() => setModal('epic')}/>}
            {view === 'analytics' && <AnalyticsView stats={projectStats(issues, sprints)} />}
            {view === 'members' && <MembersView {...{ project, user, users, refresh, privateBeta }} />}
            {view === 'trash' && <TrashView project={project} owner={user.id === project.leadId}
              refresh={refresh} onOpen={selectIssue}/>}
            {!isDemo && view === 'api-docs' && <SwaggerExplorer projectId={project.id}/>}
            {!isDemo && view === 'architecture' && <ArchitectureHub/>}
          </>}
      </main>
    </div>

    {!isDemo && invite && projects && !detail && !modal && <Dialog title="Project invitation" onClose={() => { dismissInvite(); close(); }} busy={busy}>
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
      onCreateProject={input => perform(async () => {
        const { project } = await api<{project: Project}>('/projects', input);
        if (!isDemo && !projects.length) {
          savePreference(setupKey, project.id);
          setSetupProject(project.id);
        }
        addProject(project);
      })}/>}
    {modal === 'issue' && editorProject && editor && <CreateIssueModal currentProject={editorProject}
      firstIssue={inSetup && !source && !otherProject && !issues.length}
      users={editor.users} epics={editor.epics} source={source} initialSprint={targetSprint}
      initialAssignee={personal ? user.id : undefined}
      sprints={editor.sprints.filter(s => s.status !== 'CLOSED')} destination={view === 'backlog' ? 'backlog' : 'board'}
      errorMessage={message} onClose={close} onCreateIssue={input => perform(async () => {
        const { issue } = await api<{issue: Issue}>('/issues', input);
        generation.current++;
        setCreated(issue.id);
        if (otherProject) select(editorProject);
        else {
          if (boardSprint && (issue.sprintId || 'none') !== boardSprint) setBoardSprint('');
          setData(prev => ({ ...prev, issues: [...prev.issues, issue] }));
        }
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
    {detail && editor && <IssueDetailModal key={detail.issue.id} {...detail} users={editor.users} epics={editor.epics}
      sprints={editor.sprints} busy={busy} error={message} currentUser={user}
      onClose={() => {
        if (!isDemo && history.state?.issue) history.back();
        else close();
      }} onUpdateIssue={update}
      onAddComment={(id, content) => perform(async () => {
        const { comment } = await api<{comment: Comment}>('/issues/' + id + '/comments', { content });
        setDetail(prev => ({ ...prev, comments: [...prev.comments, comment] }));
      })}
      onAddAttachment={(id, url) => perform(async () => {
        const { attachment } = await api<{attachment: Attachment}>('/issues/' + id + '/attachments', { url });
        setDetail(prev => ({ ...prev, attachments: [...prev.attachments, attachment] }));
      })}
      onDuplicate={() => {
        if (!isDemo) clearIssueLink();
        setDetail(undefined); setMessage(''); setSource(detail.issue); openIssue();
      }}
      onDeleteIssue={id => perform(async () => {
        await api('/issues/' + id, {}, 'DELETE');
        generation.current++;
        setData(prev => ({ ...prev, issues: prev.issues.filter(i => i.id !== id) }));
        setAssigned(prev => prev?.filter(i => i.id !== id));
        close();
      })}/>}
  </div>;
}
