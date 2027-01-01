import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, Menu, Moon, Plus, Search, Sun } from 'lucide-react';
import type { Account, Issue, Project } from '../types';
import { CommandPalette } from './CommandPalette';
import type { View } from './Sidebar';
import { VectrLogo } from './VectrLogo';
import { Avatar } from './Avatar';

interface HeaderProps {
  project: Project | null;
  projects: Project[];
  select: (project: Project) => void;
  user: Account;
  createIssue: () => void;
  createProject: () => void;
  navigate: (view: View) => void;
  selectIssue: (issue: Issue) => void;
  logout?: () => void;
  query: string;
  search: (q: string) => void;
  dark: boolean;
  toggleTheme: () => void;
  sidebar: boolean;
  toggleSidebar: () => void;
  searchable: boolean;
}

export function Header({ project, projects, select, user, createIssue, createProject, navigate, selectIssue,
  logout, query, search, dark, toggleTheme, sidebar, toggleSidebar, searchable }: HeaderProps) {
  const [profile, setProfile] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey ||
          !input.current || document.querySelector('dialog[open]') ||
          (event.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
      event.preventDefault();
      input.current.focus();
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  return <header className="topbar" data-project={!!project}>
    <div className="brand-slot"><VectrLogo/></div>
    {project && <>
      <button className="icon-btn" onClick={toggleSidebar} aria-label="Toggle navigation" aria-expanded={sidebar}><Menu size={21}/></button>
      <div className="select-shell switcher">
        <select aria-label="Switch project" value={project.id} onChange={e => {
          const next = projects.find(p => p.id === e.target.value);
          if (next) select(next);
          else createProject();
        }}>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          <option value="new">+ Create project</option>
        </select>
        <ChevronDown/>
      </div>
    </>}
    {project && searchable && <div className="finder">
      <Search size={18}/>
      <input ref={input} type="search" aria-label="Search issues" placeholder="Search issues…  ( / )" value={query}
        onChange={e => search(e.target.value)} onKeyDown={e => { if (e.key === 'Escape') { search(''); input.current.blur(); } }}/>
      <div className="panel">Combine keywords with <code>type:bug priority:high status:in-progress label:api assignee:me</code>. Press Escape to clear.</div>
    </div>}
    <div className="account-tools">
      {project && <CommandPalette {...{ projects, select, navigate, selectIssue, createIssue, createProject, dark, toggleTheme }}/>}
      {project && <button className="primary" aria-label="Create issue" onClick={createIssue}>
        <Plus size={18}/><span>Create issue</span>
      </button>}
      <button className="icon-btn theme-btn" aria-label={dark ? 'Light mode' : 'Dark mode'} onClick={toggleTheme}>{dark ? <Sun size={18}/> : <Moon size={18}/>}</button>
      <div className="relative" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setProfile(false); }}
        onKeyDown={e => { if (e.key === 'Escape') setProfile(false); }}>
        <button aria-label="Account menu" aria-expanded={profile} className="account-btn" onClick={() => setProfile(!profile)}>
          <Avatar user={user}/>
        </button>
        {profile && <div className="panel absolute right-0 z-20 mt-2 w-60 p-4 text-sm shadow-xl">
          <strong className="block truncate">{user.name}</strong><p className="truncate text-[var(--muted)]">{user.email}</p>
          {user.emailVerified && <p className="mt-2 text-xs font-bold text-[var(--accent)]">Email verified</p>}
          {logout ? <button className="secondary mt-4 w-full" onClick={logout}><LogOut size={15}/> Sign out</button>
            : <p className="mt-2 text-[var(--muted)]">You’re exploring Vectr as a sample teammate. Your edits stay in this tab.</p>}
        </div>}
      </div>
    </div>
  </header>;
}
