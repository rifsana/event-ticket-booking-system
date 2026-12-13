import { useState, type FormEvent } from 'react';
import { CalendarCheck2, ShieldCheck, Sparkles, Ticket } from 'lucide-react';
import { api } from '../api/client';
import type { User } from '../types';

interface AuthViewProps {
  onSuccess: (token: string, user: User) => void;
}

export function AuthView({ onSuccess }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password });
      onSuccess(result.token, result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role: 'user' | 'admin') {
    setMode('login');
    setError(null);
    if (role === 'admin') {
      setEmail('admin@eventflow.com');
      setPassword('Admin@123');
    } else {
      setEmail('alex@eventflow.com');
      setPassword('User@123');
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-8 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-400/20 text-indigo-300 text-xs font-semibold tracking-wide uppercase">
            <Ticket className="w-4 h-4" />
            EventFlow Box Office
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight text-white">
            Reserve unforgettable live moments in seconds.
          </h1>
          <p className="text-slate-400 text-base sm:text-lg leading-relaxed">
            Discover curated concerts, tech conferences, championship sports, and intimate theatre
            performances with instant seat locks and transparent cancellations.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/80">
              <Sparkles className="w-5 h-5 text-amber-400 mb-2" />
              <div className="text-sm font-semibold text-white">Instant Discovery</div>
              <div className="text-xs text-slate-400 mt-1">Filter by venue, date & price</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/80">
              <CalendarCheck2 className="w-5 h-5 text-emerald-400 mb-2" />
              <div className="text-sm font-semibold text-white">Atomic Seat Locks</div>
              <div className="text-xs text-slate-400 mt-1">Zero double-booking guarantees</div>
            </div>
            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800/80">
              <ShieldCheck className="w-5 h-5 text-indigo-400 mb-2" />
              <div className="text-sm font-semibold text-white">Admin Studio</div>
              <div className="text-xs text-slate-400 mt-1">Manage events & capacity</div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition ${
                  mode === 'login'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 py-2.5 text-sm font-semibold rounded-lg transition ${
                  mode === 'register'
                    ? 'bg-indigo-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="text-2xl font-bold text-white mb-1">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              {mode === 'login'
                ? 'Sign in to browse upcoming events and manage your tickets.'
                : 'Register to start booking tickets for upcoming events.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-4 py-3 text-sm text-rose-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@eventflow.com"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-semibold py-3 text-sm transition shadow-lg shadow-indigo-600/25"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In to EventFlow'
                    : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-800">
              <div className="text-xs font-medium text-slate-400 mb-2.5">
                Quick demo credentials
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => fillDemo('user')}
                  className="rounded-xl border border-slate-700 bg-slate-950/80 hover:border-indigo-500/60 px-3 py-2 text-xs font-medium text-slate-300 transition text-left"
                >
                  <div className="font-semibold text-white">Demo Member</div>
                  <div className="text-slate-400 truncate">alex@eventflow.com</div>
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('admin')}
                  className="rounded-xl border border-slate-700 bg-slate-950/80 hover:border-amber-500/60 px-3 py-2 text-xs font-medium text-slate-300 transition text-left"
                >
                  <div className="font-semibold text-amber-300">Demo Admin</div>
                  <div className="text-slate-400 truncate">admin@eventflow.com</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
