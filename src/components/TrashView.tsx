import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, RotateCcw, Trash2 } from 'lucide-react';
import { api } from '../api';
import type { Issue, Project } from '../types';

type Entry = Pick<Issue, 'id' | 'key' | 'summary'> & { deletedAt: string };

export function TrashView({ project, owner, refresh, onOpen }: {
  project: Project; owner: boolean; refresh: () => Promise<void>; onOpen: (issue: Issue) => void;
}) {
  const [entries, setEntries] = useState<Entry[]>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [restored, setRestored] = useState<Issue>();
  const request = useRef(0);
  const scope = '?projectId=' + encodeURIComponent(project.id);

  async function load() {
    const current = ++request.current;
    setPending(true);
    setError('');
    setRestored(undefined);
    try {
      const result = await api<{ entries: Entry[] }>('/trash' + scope);
      if (current === request.current) setEntries(result.entries);
    } catch (err) {
      if (current === request.current) { setEntries(undefined); setError(err.message); }
    } finally {
      if (current === request.current) setPending(false);
    }
  }

  useEffect(() => {
    load();
    return () => { request.current++; };
  }, [scope]);

  async function change(entry: Entry, purge: boolean) {
    if (pending || (purge && !confirm('Delete ' + entry.key + ' and its comments, links and history forever? This cannot be undone.'))) return;
    const current = ++request.current;
    setPending(true);
    setError('');
    setRestored(undefined);
    const path = '/trash/' + entry.id;
    try {
      if (purge) await api(path + scope, {}, 'DELETE');
      else {
        const { issue } = await api<{ issue: Issue }>(path + '/restore' + scope, {});
        if (current !== request.current) return;
        setRestored(issue);
        await refresh();
      }
      if (current === request.current) setEntries(prev => prev.filter(item => item.id !== entry.id));
    } catch (err) {
      if (current === request.current) setError(err.message);
    } finally {
      if (current === request.current) setPending(false);
    }
  }

  return <div className="mx-auto max-w-5xl p-4 sm:p-8">
    <div className="flex items-center justify-between gap-3">
      <h1 className="text-2xl font-bold">Trash</h1>
      <button className="secondary" onClick={load} disabled={pending}><RefreshCw size={15}/>Refresh</button>
    </div>
    <p className="mt-2 mb-6 text-sm text-[var(--muted)]">
      Restore an issue with its original key, comments, links and history. Only the project owner can delete it forever.
    </p>
    {error && <p className="notice mb-3" role="alert">{error}</p>}
    {restored && <p className="mb-4 text-sm" role="status">
      Restored {restored.key}. <button disabled={pending} onClick={() => onOpen(restored)}
        className="text-[var(--accent)] font-bold underline">Open issue</button>
    </p>}
    {!entries && pending && <p role="status">Loading Trash…</p>}
    {entries?.length === 0 && <div className="panel py-12 px-6 text-center">
      <Trash2 className="mx-auto mb-3 text-[var(--muted)]" size={28}/>
      <h2 className="font-display text-xl font-bold">Trash is empty</h2>
      <p className="text-sm text-[var(--muted)] mt-2">Issues you remove from this project will appear here.</p>
    </div>}
    {!!entries?.length && <ul className="panel divide-y divide-[var(--line)]">
      {entries.map(entry => <li key={entry.id} className="flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-0 flex-1 basis-full sm:basis-48">
          <p className="text-sm text-[var(--muted)]">{entry.key} · Removed <time dateTime={entry.deletedAt}>
            {new Date(entry.deletedAt).toLocaleDateString()}</time></p>
          <h2 className="font-bold [overflow-wrap:anywhere]">{entry.summary}</h2>
        </div>
        <button className="secondary" disabled={pending} aria-label={'Restore ' + entry.key}
          onClick={() => change(entry, false)}><RotateCcw size={15}/>Restore</button>
        {owner && <button className="text-sm text-red-700 dark:text-red-300 hover:underline p-1"
          disabled={pending} aria-label={'Delete ' + entry.key + ' forever'} onClick={() => change(entry, true)}>Delete forever</button>}
      </li>)}
    </ul>}
  </div>;
}
