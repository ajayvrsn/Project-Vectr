import React from 'react';
import { ChartNoAxesColumn, CodeXml, Columns3, Layers, List, ListChecks, Map, Plus, Trash2, Users, X } from 'lucide-react';
import type { Project } from '../types';
import { isDemo } from '../environment';

const links = [
  ['my-work', 'My Work', ListChecks],
  ['board', 'Board', Columns3], ['backlog', 'Backlog', List], ['epics', 'Roadmap', Map],
  ['analytics', 'Reports', ChartNoAxesColumn], ['members', 'Members', Users],
  ['trash', 'Trash', Trash2],
  ['api-docs', 'API explorer', CodeXml], ['architecture', 'Architecture', Layers]
] as const;
export type View = typeof links[number][0];
export const workspaceLinks = links.filter(([id]) => !isDemo || (id !== 'api-docs' && id !== 'architecture'));

export function Sidebar({ project, view, navigate, close, createProject }: {
  project: Project; view: View; navigate: (view: View) => void;
  close: () => void; createProject: () => void;
}) {
  return <aside className="sidebar" onKeyDown={e => { if (e.key === 'Escape') close(); }}>
    <div className="flex items-center gap-2 p-2 lg:hidden">
      <strong className="flex-1 truncate">{project.name}</strong>
      <button className="icon-btn" aria-label="Close navigation" onClick={close}><X size={18}/></button>
    </div>
    <nav aria-label="Project">
      {workspaceLinks.map(([id, label, Icon]) => <React.Fragment key={id}>
        {(id === 'my-work' || id === 'api-docs') && <h3>{id === 'my-work' ? 'Workspace' : 'Developer tools'}</h3>}
        <button aria-current={view === id ? 'page' : undefined} onClick={() => navigate(id)}>
          <Icon size={19}/>{label}
        </button>
      </React.Fragment>)}
    </nav>
    <button className="secondary" onClick={createProject}><Plus size={18}/>New project</button>
  </aside>;
}
