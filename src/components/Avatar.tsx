import React from 'react';
import { UserRound } from 'lucide-react';
import type { User } from '../types';

const colors = ['#ffdac2', '#d9e4fb', '#dfd6ff', '#c6edd6', '#f2d9e8', '#f6e6b7'];
export function Avatar({ user }: { user?: User }) {
  if (!user) return <span className="initials" title="Unassigned"><UserRound size={15}/></span>;
  const parts = user.name.trim().split(/\s+/);
  const initials = [parts[0], ...(parts.length > 1 ? [parts.at(-1)] : [])].map(s => Array.from(s)[0]).join('');
  const color = Array.from(user.name).reduce((n, char) => n + char.codePointAt(0), 0);
  return <span className="initials" title={user.name} style={{ backgroundColor: colors[color % colors.length] }}>
    {initials.toUpperCase()}
  </span>;
}
