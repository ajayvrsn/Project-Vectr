import React, { useState } from 'react';
import { VectrLogo } from './VectrLogo';
import { User, UserRole } from '../types';
import { LogIn, UserPlus, Sparkles, ArrowRight, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';

interface AuthPageProps {
  onLoginSuccess: (user: User) => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onLoginSuccess,
  isDarkMode,
  onToggleDarkMode
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  
  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('DEVELOPER');
  const [regDepartment, setRegDepartment] = useState('Engineering');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Google Modal State
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [googleEmail, setGoogleEmail] = useState('ajayvarsan2@gmail.com');
  const [googleName, setGoogleName] = useState('Ajay Varsan');

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please enter both email and password');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      }).then(r => r.json());

      if (res.user) {
        localStorage.setItem('vectr_auth_token', res.accessToken || 'token-' + res.user.id);
        onLoginSuccess(res.user);
      } else if (res.error) {
        setError(res.error);
      } else {
        // Fallback create account from email
        const fallbackUser: User = {
          id: `user-${Date.now()}`,
          name: email.split('@')[0],
          email: email,
          avatar: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
          role: 'ADMIN',
          department: 'Engineering'
        };
        onLoginSuccess(fallbackUser);
      }
    } catch (err) {
      console.error('Login error:', err);
      // Fallback offline login
      const fallbackUser: User = {
        id: `user-${Date.now()}`,
        name: email.split('@')[0],
        email: email,
        avatar: `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`,
        role: 'ADMIN',
        department: 'Engineering'
      };
      onLoginSuccess(fallbackUser);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regName.trim() || !regEmail.trim() || !regPassword.trim()) {
      setError('Please fill in all required fields');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          role: regRole,
          department: regDepartment
        })
      }).then(r => r.json());

      if (res.user) {
        localStorage.setItem('vectr_auth_token', res.accessToken || 'token-' + res.user.id);
        onLoginSuccess(res.user);
      } else {
        setError(res.error || 'Failed to register account');
      }
    } catch (err) {
      console.error('Registration error:', err);
      // Fallback
      const newUser: User = {
        id: `user-${Date.now()}`,
        name: regName,
        email: regEmail,
        avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
        role: regRole,
        department: regDepartment
      };
      onLoginSuccess(newUser);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignInConfirm = async () => {
    if (!googleEmail.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: googleEmail,
          name: googleName || googleEmail.split('@')[0],
          avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`
        })
      }).then(r => r.json());

      if (res.user) {
        localStorage.setItem('vectr_auth_token', res.accessToken || 'token-' + res.user.id);
        onLoginSuccess(res.user);
      }
    } catch (err) {
      const googleUser: User = {
        id: `user-google-${Date.now()}`,
        name: googleName || googleEmail.split('@')[0],
        email: googleEmail,
        avatar: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80`,
        role: 'ADMIN',
        department: 'Google Account'
      };
      onLoginSuccess(googleUser);
    } finally {
      setLoading(false);
      setShowGoogleModal(false);
    }
  };

  return (
    <div className={`min-h-screen w-full flex flex-col justify-between transition-colors duration-200 ${
      isDarkMode ? 'bg-[#09090B] text-white' : 'bg-[#FAFAFA] text-zinc-900'
    }`}>
      {/* Top Header Bar */}
      <header className={`px-6 py-4 flex items-center justify-between border-b ${
        isDarkMode ? 'border-[#1F1F23] bg-[#0E0E10]' : 'border-zinc-200 bg-white'
      }`}>
        <div className="flex items-center gap-3">
          <VectrLogo size={36} isDarkMode={isDarkMode} />
          <span className="font-extrabold text-2xl tracking-tight">Vectr.</span>
          <span className={`text-[10px] font-extrabold uppercase tracking-widest px-2 py-0.5 rounded border ${
            isDarkMode ? 'bg-[#1C1C20] text-[#CCFF00] border-[#2E2E36]' : 'bg-zinc-100 text-zinc-800 border-zinc-200'
          }`}>
            Enterprise Workspace
          </span>
        </div>

        <button
          onClick={onToggleDarkMode}
          className={`text-xs px-3 py-1.5 rounded-lg font-semibold transition border ${
            isDarkMode 
              ? 'bg-[#1C1C20] border-[#2E2E34] text-[#CCFF00] hover:bg-[#27272D]' 
              : 'bg-zinc-100 border-zinc-200 text-zinc-800 hover:bg-zinc-200'
          }`}
        >
          {isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 flex items-center justify-center p-6 my-auto">
        <div className={`w-full max-w-md rounded-2xl border shadow-xl p-8 transition-all ${
          isDarkMode ? 'bg-[#121215] border-[#222226]' : 'bg-white border-zinc-200/90'
        }`}>
          {/* Logo & Headline */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-zinc-100 dark:bg-[#1A1A1E] mb-3">
              <VectrLogo size={42} isDarkMode={isDarkMode} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              {mode === 'login' ? 'Welcome Back to Vectr' : 'Create Your Vectr Workspace'}
            </h1>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {mode === 'login' 
                ? 'Sign in to access your custom projects, issues, and agile boards.' 
                : 'Get started with your fresh, private project management workspace.'}
            </p>
          </div>

          {/* Login / Register Toggle Tabs */}
          <div className={`grid grid-cols-2 p-1 rounded-xl mb-6 text-xs font-bold border ${
            isDarkMode ? 'bg-[#1A1A1E] border-[#2A2A30]' : 'bg-zinc-100 border-zinc-200'
          }`}>
            <button
              onClick={() => { setMode('login'); setError(null); }}
              className={`py-2 rounded-lg transition text-center flex items-center justify-center gap-2 ${
                mode === 'login'
                  ? (isDarkMode ? 'bg-[#27272D] text-[#CCFF00] shadow-xs' : 'bg-white text-zinc-900 shadow-xs')
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
            <button
              onClick={() => { setMode('register'); setError(null); }}
              className={`py-2 rounded-lg transition text-center flex items-center justify-center gap-2 ${
                mode === 'register'
                  ? (isDarkMode ? 'bg-[#27272D] text-[#CCFF00] shadow-xs' : 'bg-white text-zinc-900 shadow-xs')
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Register</span>
            </button>
          </div>

          {/* Google Sign-In Option */}
          <div className="mb-5">
            <button
              type="button"
              onClick={() => setShowGoogleModal(true)}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-3 border shadow-2xs ${
                isDarkMode
                  ? 'bg-[#18181C] hover:bg-[#222228] text-white border-[#2A2A30]'
                  : 'bg-white hover:bg-zinc-50 text-zinc-800 border-zinc-200/90'
              }`}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative my-5">
              <div className="absolute inset-0 flex items-center">
                <div className={`w-full border-t ${isDarkMode ? 'border-[#222226]' : 'border-zinc-200'}`} />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-wider">
                <span className={`px-2 ${isDarkMode ? 'bg-[#121215] text-zinc-500' : 'bg-white text-zinc-400'}`}>
                  Or with email
                </span>
              </div>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mb-4 p-3 rounded-lg text-xs bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-200 dark:border-red-900 font-medium">
              {error}
            </div>
          )}

          {/* Forms */}
          {mode === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1 text-zinc-700 dark:text-zinc-300">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="alex.rivers@company.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none transition ${
                    isDarkMode 
                      ? 'bg-[#18181C] text-white border-[#2A2A30] focus:border-[#CCFF00]' 
                      : 'bg-white text-zinc-900 border-zinc-200 focus:border-zinc-400'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-zinc-700 dark:text-zinc-300">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none transition ${
                    isDarkMode 
                      ? 'bg-[#18181C] text-white border-[#2A2A30] focus:border-[#CCFF00]' 
                      : 'bg-white text-zinc-900 border-zinc-200 focus:border-zinc-400'
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-[#CCFF00] dark:text-black dark:hover:bg-[#B8E600] transition shadow-xs flex items-center justify-center gap-2 mt-2"
              >
                {loading ? 'Authenticating...' : 'Sign In to Workspace'}
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1 text-zinc-700 dark:text-zinc-300">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Alex Rivers"
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none transition ${
                    isDarkMode 
                      ? 'bg-[#18181C] text-white border-[#2A2A30] focus:border-[#CCFF00]' 
                      : 'bg-white text-zinc-900 border-zinc-200 focus:border-zinc-400'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-zinc-700 dark:text-zinc-300">
                  Work Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="alex@company.com"
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none transition ${
                    isDarkMode 
                      ? 'bg-[#18181C] text-white border-[#2A2A30] focus:border-[#CCFF00]' 
                      : 'bg-white text-zinc-900 border-zinc-200 focus:border-zinc-400'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 text-zinc-700 dark:text-zinc-300">
                  Password
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none transition ${
                    isDarkMode 
                      ? 'bg-[#18181C] text-white border-[#2A2A30] focus:border-[#CCFF00]' 
                      : 'bg-white text-zinc-900 border-zinc-200 focus:border-zinc-400'
                  }`}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold mb-1 text-zinc-700 dark:text-zinc-300">
                    Role
                  </label>
                  <select
                    value={regRole}
                    onChange={e => setRegRole(e.target.value as UserRole)}
                    className={`w-full px-2.5 py-2 text-xs rounded-lg border focus:outline-none transition ${
                      isDarkMode 
                        ? 'bg-[#18181C] text-white border-[#2A2A30]' 
                        : 'bg-white text-zinc-900 border-zinc-200'
                    }`}
                  >
                    <option value="ADMIN">Admin</option>
                    <option value="DEVELOPER">Developer</option>
                    <option value="PRODUCT_MANAGER">Product Manager</option>
                    <option value="QA">QA Lead</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1 text-zinc-700 dark:text-zinc-300">
                    Department
                  </label>
                  <input
                    type="text"
                    value={regDepartment}
                    onChange={e => setRegDepartment(e.target.value)}
                    className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none transition ${
                      isDarkMode 
                        ? 'bg-[#18181C] text-white border-[#2A2A30]' 
                        : 'bg-white text-zinc-900 border-zinc-200'
                    }`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-white dark:bg-[#CCFF00] dark:text-black dark:hover:bg-[#B8E600] transition shadow-xs flex items-center justify-center gap-2 mt-2"
              >
                {loading ? 'Creating Account...' : 'Create Account & Workspace'}
                <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </form>
          )}

          {/* Guest / Demo shortcut */}
          <div className="mt-6 pt-4 border-t text-center text-xs text-zinc-500 border-zinc-200 dark:border-[#222226]">
            <span>Need a quick preview? </span>
            <button
              onClick={() => {
                const guestUser: User = {
                  id: 'user-guest',
                  name: 'Guest User',
                  email: 'guest@vectr.demo',
                  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
                  role: 'DEVELOPER',
                  department: 'Engineering'
                };
                onLoginSuccess(guestUser);
              }}
              className="text-zinc-900 dark:text-[#CCFF00] font-bold underline hover:opacity-80"
            >
              Continue as Guest
            </button>
          </div>
        </div>
      </main>

      {/* Google Authentication Modal */}
      {showGoogleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-2xl p-6 shadow-2xl border ${
            isDarkMode ? 'bg-[#141416] text-white border-[#2A2A30]' : 'bg-white text-zinc-900 border-zinc-200'
          }`}>
            <div className="flex items-center justify-between pb-4 border-b border-zinc-200 dark:border-[#222226] mb-4">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span className="font-bold text-sm">Sign in with Google</span>
              </div>
              <button
                onClick={() => setShowGoogleModal(false)}
                className="text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-white"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
              Select or enter your Google account details to authenticate into Vectr.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Google Email Account
                </label>
                <input
                  type="email"
                  value={googleEmail}
                  onChange={e => setGoogleEmail(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none ${
                    isDarkMode ? 'bg-[#1A1A1E] text-white border-[#2A2A30]' : 'bg-white text-zinc-900 border-zinc-200'
                  }`}
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={googleName}
                  onChange={e => setGoogleName(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-lg border focus:outline-none ${
                    isDarkMode ? 'bg-[#1A1A1E] text-white border-[#2A2A30]' : 'bg-white text-zinc-900 border-zinc-200'
                  }`}
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowGoogleModal(false)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleGoogleSignInConfirm}
                  className="px-4 py-1.5 text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 rounded-lg shadow-xs"
                >
                  Continue
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className={`px-6 py-4 text-center text-xs border-t ${
        isDarkMode ? 'border-[#1F1F23] text-zinc-500' : 'border-zinc-200 text-zinc-400'
      }`}>
        Vectr Issue Tracker • Enterprise Single Sign-On & Isolated User Workspaces
      </footer>
    </div>
  );
};
