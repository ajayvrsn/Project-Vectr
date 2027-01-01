import React, { useState } from 'react';
import { Copy, Link2, UserMinus } from 'lucide-react';
import { api } from '../api';
import { isDemo } from '../environment';
import { Avatar } from './Avatar';
import type { Project, User } from '../types';

export function MembersView({ project, user, users, refresh, privateBeta }: {
  project: Project; user: User; users: User[]; refresh: () => void; privateBeta: boolean;
}) {
  const owner = !isDemo && user.id === project.leadId;
  const [link, setLink] = useState('');
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  async function manage(action: 'generate' | 'revoke' | 'remove', member?: User) {
    if (action === 'remove' && !confirm('Remove ' + member.name + ' and unassign their issues? This also cancels any open invitation.')) return;
    setMessage('');
    setPending(true);
    try {
      const path = '/projects/' + project.id;
      if (action === 'generate') {
        const { token } = await api<{ token: string }>(path + '/invite', {});
        setLink(location.origin + '/#invite=' + token);
      } else {
        await api(path + (member ? '/members/' + member.id : '/invite'), {}, 'DELETE');
        setLink('');
        setMessage(member ? 'Member removed.' : 'Invitation cancelled.');
        refresh();
      }
    } catch (err) { setMessage(err.message); }
    finally { setPending(false); }
  }
  return <div className="h-full overflow-y-auto p-4 sm:p-8">
    <h1 className="mb-5 text-2xl font-bold tracking-tight">Members</h1>
    <div className="panel max-w-2xl space-y-4 p-5 text-sm">
      <p>{isDemo ? 'Assign issues to these sample teammates. Invitations and member changes are disabled in the demo.' :
        owner ? 'Invite one person at a time. Any signed-in user with the link can join and edit this project. The link works once and expires after 24 hours. Creating a new link cancels the previous one.' :
        'Only the project owner can invite or remove members.'}</p>
      {owner && privateBeta && <p className="account-note">
        New users need beta approval before they can accept a project invitation.
      </p>}
      {owner && <div className="flex flex-wrap gap-2">
        <button className="primary" disabled={pending} onClick={() => manage('generate')}><Link2 size={16}/>Create invite link</button>
        <button className="secondary" disabled={pending} onClick={() => manage('revoke')}>Cancel open invite</button>
      </div>}
      {link && <div className="flex gap-2">
        <input aria-label="Invite link" value={link} readOnly onFocus={e => e.target.select()} className="field min-w-0"/>
        <button className="secondary" onClick={async () => {
          try { await navigator.clipboard.writeText(link); setMessage('Link copied.'); }
          catch { setMessage('Select the link and copy it manually.'); }
        }}><Copy size={15}/>Copy</button>
      </div>}
      {message && <p role="status">{message}</p>}
      {users.map(person => <div className="flex items-center gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800" key={person.id}>
        <Avatar user={person}/>
        <span className="min-w-0 flex-1 truncate font-medium">{person.name}{person.id === user.id && ' (you)'}</span>
        {person.id === project.leadId ? 'Owner' : owner ?
          <button className="secondary" disabled={pending} onClick={() => manage('remove', person)}><UserMinus size={15}/>Remove</button> : 'Member'}
      </div>)}
    </div>
  </div>;
}
