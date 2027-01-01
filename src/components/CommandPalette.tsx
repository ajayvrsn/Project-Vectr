import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Folder, Hash, Moon, Plus, Search, Sun, X, type LucideIcon } from 'lucide-react';
import { api } from '../api';
import type { Issue, Project } from '../types';
import { Dialog } from './Dialog';
import { workspaceLinks, type View } from './Sidebar';

type Props = {
  projects: Project[];
  select: (project: Project) => void;
  navigate: (view: View) => void;
  selectIssue: (issue: Issue) => void;
  createProject: () => void;
  createIssue: () => void;
  dark: boolean;
  toggleTheme: () => void;
};

type Choice = { name: string; context: string; icon: LucideIcon; run: () => void };

export function CommandPalette(props: Props) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if ((!event.ctrlKey && !event.metaKey) || event.key.toLowerCase() !== 'k' || event.altKey || event.shiftKey) return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setOpen(true);
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  return <>
    <button className="secondary px-2" title="Quick search (Ctrl or ⌘ + K)" aria-label="Quick search"
      aria-keyshortcuts="Control+k Meta+k" onClick={() => setOpen(true)}>
      <Search size={17}/><kbd className="hidden xl:inline text-sm">{/Mac/.test(navigator.platform) ? '⌘ K' : 'Ctrl K'}</kbd>
    </button>
    {open && <SearchDialog {...props} close={() => setOpen(false)}/>}
  </>;
}

function SearchDialog({ projects, select, navigate, selectIssue, createProject, createIssue, dark, toggleTheme, close }: Props & { close: () => void }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [matches, setMatches] = useState<Issue[]>([]);
  const [status, setStatus] = useState('');
  const list = useRef<HTMLDivElement>(null);
  const term = query.trim().toLowerCase();

  useEffect(() => {
    setMatches([]);
    setStatus(term ? 'Searching issues…' : '');
    if (!term) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const result = await api<{ issues: Issue[] }>('/issues?search=' + encodeURIComponent(term));
        if (cancelled) return;
        setMatches(result.issues.slice(0, 25));
        setStatus(result.issues.length > 25 ? 'Showing 25 issues. Type more to narrow the results.' : '');
      } catch {
        if (!cancelled) setStatus('Could not search issues. Check your connection and try again.');
      }
    }, 180);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [term]);

  const actions: Choice[] = [
    { name: 'Create issue', context: 'Action', icon: Plus, run: createIssue },
    { name: 'New project', context: 'Action', icon: Folder, run: createProject },
    { name: dark ? 'Light mode' : 'Dark mode', context: 'Action', icon: dark ? Sun : Moon, run: toggleTheme },
    ...workspaceLinks.map(([id, name, icon]) => ({ name, icon, context: 'Go to', run: () => navigate(id) }))
  ];
  const choices: Choice[] = [
    ...actions.filter(item => item.name.toLowerCase().includes(term)),
    ...projects.filter(p => (p.key + ' ' + p.name).toLowerCase().includes(term)).map(p => ({
      name: p.name, context: 'Project · ' + p.key, icon: Folder, run: () => select(p)
    })),
    ...matches.map(issue => ({
      name: issue.key + ' · ' + issue.summary, icon: Hash,
      context: projects.find(p => p.id === issue.projectId)?.name ?? 'Issue', run: () => selectIssue(issue)
    }))
  ];
  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active, term]);

  function choose(item: Choice) {
    close();
    item.run();
  }
  return <Dialog title="Quick search" onClose={close}>
    <div className="panel w-full max-w-xl max-h-[85dvh] flex flex-col overflow-hidden shadow-xl">
      <div className="flex items-center gap-3 p-3 border-b border-[var(--line)]">
        <Search className="text-[var(--accent)]" size={20}/>
        <input data-focus role="combobox" aria-label="Search projects, issues and actions" aria-expanded="true"
          aria-autocomplete="list" aria-controls="quick-results" aria-activedescendant={choices[active] ? 'quick-' + active : undefined}
          className="min-w-0 flex-1 p-2 rounded" placeholder="Projects, issues and actions…" value={query}
          onChange={event => { setQuery(event.target.value); setActive(0); }} onKeyDown={event => {
            if (event.nativeEvent.isComposing || !choices.length) return;
            if (event.key === 'Enter') { event.preventDefault(); choose(choices[active]); }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setActive((active + (event.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length);
            }
          }}/>
        <button aria-label="Close quick search" className="icon-btn" onClick={close}><X size={18}/></button>
      </div>
      <div ref={list} id="quick-results" role="listbox" aria-label="Results" className="max-h-[54dvh] overflow-y-auto p-2">
        {choices.map(({ name, icon: Icon, context }, index) =>
          <button key={index} type="button" role="option" id={'quick-' + index} tabIndex={-1}
            className="flex items-center text-left gap-3 rounded-lg py-3 px-3 w-full hover:bg-[var(--wash)] aria-selected:bg-[var(--highlight)]"
            aria-selected={active === index} onMouseDown={e => e.preventDefault()} onClick={() => choose(choices[index])}>
            <Icon size={17} className="text-[var(--accent)]"/>
            <span className="flex-1 min-w-0 line-clamp-2 [overflow-wrap:anywhere] font-semibold text-sm">{name}</span>
            <span className="max-w-[32%] truncate text-xs text-[var(--muted)]">{context}</span>
            {active === index && <ArrowUpRight size={15}/>}
          </button>)}
      </div>
      <div role="status" className="text-sm px-5 py-3 border-t border-[var(--line)] text-[var(--muted)]">
        {status || (choices.length ? <>
          <span className="hidden sm:inline">↑ ↓ to move · Enter to choose · Esc to close</span>
          <span className="sm:hidden">Tap a result to open it</span>
        </> : 'No matches. Try an issue key or project name.')}
      </div>
    </div>
  </Dialog>;
}
