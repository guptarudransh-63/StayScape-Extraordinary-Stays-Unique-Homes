import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Lock, Mail, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const query = new URLSearchParams(location.search);
  const redirect = query.get('redirect') || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setIsLoading(true);
      setError('');
      await login(email, password);
      navigate(redirect);
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDemoFill = async (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    try {
      setIsLoading(true);
      setError('');
      await login(demoEmail, 'password123');
      navigate(redirect);
    } catch (err) {
      setError(err.message || 'Failed to login with demo account.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-elevated border border-warm-200">
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-coral-500 text-white flex items-center justify-center mx-auto mb-4 shadow-md shadow-coral-500/20">
            <svg className="w-7 h-7 fill-current" viewBox="0 0 24 24">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
          </div>
          <h1 className="text-2xl font-black text-charcoal-900 tracking-tight">Welcome to StayScape</h1>
          <p className="text-stone-500 text-xs mt-1">Log in to manage trips, wishlists, and properties.</p>
        </div>

        {/* Demo Fast Login Pills */}
        <div className="mb-6 p-4 rounded-2xl bg-stone-50 border border-warm-200 text-center">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-500 mb-2 flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-coral-500" />
            Instant Demo Logins
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDemoFill('guest@stayscape.com')}
              className="px-2 py-1.5 rounded-xl bg-white border border-warm-200 text-xs font-bold text-charcoal-900 hover:border-coral-500 hover:text-coral-500 transition-colors shadow-sm"
            >
              Guest
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('sarah@stayscape.com')}
              className="px-2 py-1.5 rounded-xl bg-white border border-warm-200 text-xs font-bold text-charcoal-900 hover:border-coral-500 hover:text-coral-500 transition-colors shadow-sm"
            >
              Host
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('admin@stayscape.com')}
              className="px-2 py-1.5 rounded-xl bg-white border border-warm-200 text-xs font-bold text-charcoal-900 hover:border-coral-500 hover:text-coral-500 transition-colors shadow-sm"
            >
              Admin
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border border-warm-200 text-sm focus:outline-none focus:ring-2 focus:ring-coral-500 font-medium"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-coral-500 hover:bg-coral-600 text-white font-extrabold text-sm shadow-md shadow-coral-500/20 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center text-xs text-stone-500">
          Don't have an account?{' '}
          <Link to="/register" className="font-bold text-charcoal-900 hover:underline">
            Sign up
          </Link>
        </div>
      </div>
    </div>
  );
}
