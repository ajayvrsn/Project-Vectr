import React, { useState } from 'react';
import { ArrowRight, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { VectrLogo } from './VectrLogo';
import { PrintGallery } from './PrintGallery';
import type { User } from '../types';
import { api } from '../api';

interface AuthPageProps {
  onLoginSuccess: (user: User) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  invited: boolean;
  message?: string;
}

export function AuthPage({ onLoginSuccess, isDarkMode, onToggleDarkMode, invited, message }: AuthPageProps) {
  const [register, setRegister] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setError('');
    setLoading(true);
    try {
      const { user } = await api<{ user: User }>(register ? '/auth/register' : '/auth/login', data);
      onLoginSuccess(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }


  return <div className="welcome">
    <header>
      <VectrLogo/>
      <button aria-label={isDarkMode ? 'Light mode' : 'Dark mode'} className="icon-btn" onClick={onToggleDarkMode}>
        {isDarkMode ? <Sun size={24}/> : <Moon size={24}/>}
      </button>
    </header>
    <main>
      <div className="entry">
        <h1>{register ? 'Create your account' : 'Sign in to Vectr'}</h1>
        <p>{invited ? 'Sign in or create an account to join the project.' :
          register ? 'Your projects stay private until you invite someone.' : 'Pick up where your team left off.'}</p>
        <form onSubmit={submit}>
          {(error || message) && <p role="alert" className="notice">{error || message}</p>}
          {register && <label>Name
            <input required autoComplete="name" name="name" maxLength={80} pattern=".*\S.*" placeholder="Your name" className="field"/>
          </label>}
          <label>Email
            <input required type="email" autoComplete="email" name="email" maxLength={254} placeholder="you@example.com" className="field"/>
          </label>
          <div>
            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input required type={visible ? 'text' : 'password'} name="password" id="password" minLength={12} maxLength={256}
                autoComplete={register ? 'new-password' : 'current-password'} placeholder={register ? 'At least 12 characters' : 'Enter your password'} className="field"/>
              <button type="button" onClick={() => setVisible(!visible)} className="icon-btn" aria-label={visible ? 'Hide password' : 'Show password'}>
                {visible ? <EyeOff size={19}/> : <Eye size={19}/>}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="entry-submit">
            {loading ? 'Please wait…' : register ? 'Create account' : 'Sign in'}<ArrowRight size={23}/>
          </button>
        </form>
        <footer>
          {register ? 'Already have an account?' : 'New to Vectr?'}{' '}
          <button disabled={loading} onClick={() => { setRegister(!register); setError(''); setVisible(false); }}>
            {register ? 'Sign in' : 'Create account'}
          </button>
        </footer>
      </div>
    </main>
    <PrintGallery/>
  </div>;
}
