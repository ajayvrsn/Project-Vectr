import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Moon, Sun } from 'lucide-react';
import { VectrLogo } from './VectrLogo';
import { PrintGallery } from './PrintGallery';
import type { Account, MailMode } from '../types';
import { api } from '../api';

export type Session = { user: Account | null; mailMode: MailMode; privateBeta: boolean };
export type AccountLink = { kind: 'reset' | 'verify'; token: string };

interface AuthPageProps {
  session: Session;
  link?: AccountLink;
  dismissLink: () => void;
  onSession: (session: Session) => void;
  signedOut: (message?: string) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  invited: boolean;
  message?: string;
}

const headings = {
  login: 'Sign in to Vectr',
  register: 'Create your account',
  forgot: 'Forgot password?',
  sent: 'Check your email',
  reset: 'Set a new password',
  done: 'Password changed',
  waiting: 'Verify your email',
  verify: 'Confirm your email'
};
type Step = keyof typeof headings;

function PasswordField({ login, confirm = false, forgot }: {
  login?: boolean; confirm?: boolean; forgot?: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const name = confirm ? 'confirm' : 'password';
  return <div>
    <div className="flex items-center justify-between gap-2">
      <label htmlFor={name}>{confirm ? 'Confirm password' : 'Password'}</label>
      {forgot && <button type="button" className="forgot-link" onClick={forgot}>Forgot password?</button>}
    </div>
    <div className="password-field">
      <input required type={visible ? 'text' : 'password'} name={name} id={name} minLength={12} maxLength={256}
        autoComplete={login ? 'current-password' : 'new-password'} className="field"
        placeholder={confirm ? 'Repeat your new password' : login ? 'Enter your password' : 'At least 12 characters'}/>
      <button type="button" onClick={() => setVisible(!visible)} className="icon-btn"
        aria-label={(visible ? 'Hide' : 'Show') + (confirm ? ' confirmation' : ' password')}>
        {visible ? <EyeOff size={19}/> : <Eye size={19}/>}
      </button>
    </div>
  </div>;
}

export function AuthPage({ session, link, dismissLink, onSession, signedOut, isDarkMode,
  onToggleDarkMode, invited, message }: AuthPageProps) {
  const { user, mailMode, privateBeta } = session;
  const [step, setStep] = useState<Step>(() => {
    if (link?.kind === 'reset') return 'reset';
    if (user) return link ? 'verify' : 'waiting';
    return 'login';
  });
  const [email, setEmail] = useState(user?.email || '');
  const [error, setError] = useState(message || '');
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => { if (error) alert.current?.scrollIntoView({ block: 'nearest' }); }, [error]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const login = step === 'login';
  const register = step === 'register';
  const verifying = step === 'waiting' || step === 'verify';
  const descriptions: Record<Step, string> = {
    login: link?.kind === 'verify' ? 'Sign in with the account that received the verification link.' :
      invited && privateBeta ? 'Sign in to join the project. New accounts need beta approval.' :
      invited ? 'Sign in or create an account to join the project.' : 'Pick up where your team left off.',
    register: privateBeta ? 'Use the email address approved for the beta. We’ll send you a verification link.' :
      invited ? 'Create an account to accept your invitation.' : 'Your projects stay private until you invite someone.',
    forgot: 'Enter your account email to request a password reset link.',
    sent: 'If an account exists for ' + email + ', you’ll receive a link that works once for 30 minutes.',
    reset: 'Use at least 12 characters. Changing your password signs you out on every device.',
    done: 'Sign in again with your new password.',
    waiting: 'Check ' + email + ' for your verification link. It expires in 24 hours.',
    verify: 'Confirm that ' + email + ' is your email address.'
  };
  const actions: Record<Step, string> = {
    login: 'Sign in', register: 'Create account', forgot: 'Send reset link', sent: 'Back to sign in',
    reset: 'Save new password', done: 'Sign in', waiting: 'Resend email', verify: 'Verify email'
  };

  function go(next: Step) {
    setStep(next);
    setError('');
    setNotice('');
  }

  async function run(action: () => Promise<void>) {
    if (loading) return;
    setLoading(true);
    setError('');
    setNotice('');
    try { await action(); }
    catch (err) {
      if (verifying && err.status === 401) signedOut('Sign in again to verify your email.');
      else setError(err.message);
    } finally { setLoading(false); }
  }

  async function resend() {
    const { user: updated } = await api<{user: Account}>('/auth/resend-verification', {});
    if (updated.emailVerified) onSession({ ...session, user: updated });
    if (link) dismissLink();
    else if (!updated.emailVerified) setNotice('A fresh link is on its way. Use the most recent email.');
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => {
      switch (step) {
        case 'login':
        case 'register':
          onSession(await api<Session>('/auth/' + step, data));
          break;
        case 'forgot':
          await api('/auth/forgot-password', { email });
          go('sent');
          break;
        case 'reset':
          if (data.password !== data.confirm) { setError('The passwords don’t match.'); return; }
          await api('/auth/reset-password', { token: link.token, password: data.password });
          go('done');
          break;
        case 'waiting':
          await resend();
          break;
        case 'verify': {
          const result = await api<{user: Account}>('/auth/verify-email', { token: link.token });
          onSession({ ...session, user: result.user });
          dismissLink();
          break;
        }
        case 'done':
        case 'sent':
          if (link?.kind === 'reset') window.location.replace(location.pathname);
          else go('login');
      }
    });
  }

  return <div className="welcome">
    <header>
      <VectrLogo/>
      <button className="icon-btn" aria-label={isDarkMode ? 'Light mode' : 'Dark mode'} onClick={onToggleDarkMode}>
        {isDarkMode ? <Sun/> : <Moon/>}
      </button>
    </header>
    <main>
      <div className={'entry' + (login ? '' : ' account-step')}>
        {privateBeta && (login || register) && <span className="beta-label">
          <LockKeyhole size={15} aria-hidden="true"/>Private beta
        </span>}
        <h1>{headings[step]}</h1>
        <p aria-live="polite">{descriptions[step]}</p>
        <form onSubmit={submit} key={step}>
          {error && <p ref={alert} role="alert" className="notice">{error}</p>}
          {notice && <p role="status" className="account-note">{notice}</p>}
          {invited && step === 'waiting' && <p className="account-note">
            After verification, return to this tab or reopen your invitation to join the project.
          </p>}
          {mailMode === 'preview' && (step === 'waiting' || step === 'sent') &&
            <p className="account-note">Local preview only. Open the newest file in <code>data/mail-preview/</code> on this computer.</p>}
          {register && <label>Name
            <input required autoComplete="name" name="name" maxLength={80} pattern=".*\S.*" placeholder="Your name" className="field"/>
          </label>}
          {(login || register || step === 'forgot') && <label>Email
            <input required type="email" autoComplete="email" name="email" maxLength={254}
              value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" className="field"/>
          </label>}
          {(login || register || step === 'reset') && <PasswordField login={login}
            forgot={login && mailMode !== 'off' && !loading ? () => go('forgot') : undefined}/>}
          {step === 'reset' && <PasswordField confirm/>}
          <button type="submit" disabled={loading} className="entry-submit">
            {loading ? 'Please wait…' : actions[step]}<ArrowRight size={23}/>
          </button>
        </form>
        <footer>
          {(login || register) && !link && <>
            {register ? 'Already have an account?' : privateBeta ? 'Approved for the beta?' : 'New to Vectr?'}{' '}
            <button disabled={loading} onClick={() => go(register ? 'login' : 'register')}>
              {register ? 'Sign in' : 'Create account'}
            </button>
          </>}
          {step === 'forgot' && <button disabled={loading} onClick={() => go('login')}>Back to sign in</button>}
          {step === 'sent' && <button disabled={loading} onClick={() => go('forgot')}>Try another email</button>}
          {step === 'reset' && <button disabled={loading} onClick={() => go('forgot')}>Request a new link</button>}
          {step === 'verify' && !user?.emailVerified && <button disabled={loading} onClick={() => run(resend)}>Resend email</button>}
          {verifying && <button disabled={loading} onClick={() => run(async () => {
            await api('/auth/logout', {});
            signedOut();
          })}>Sign out</button>}
          {link && step !== 'done' && (!verifying || user?.emailVerified) &&
            <button disabled={loading} onClick={dismissLink}>Cancel</button>}
        </footer>
      </div>
    </main>
    <PrintGallery/>
  </div>;
}
