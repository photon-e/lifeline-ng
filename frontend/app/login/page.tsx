'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useState } from 'react';
import { getErrorMessage, login, register, showDemoLogins } from '../../lib/api';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get('next') || '/';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'citizen' | 'responder'>('citizen');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const fillDemo = (demoUser: string, demoPassword: string) => {
    setMode('login');
    setUsername(demoUser);
    setPassword(demoPassword);
    setError('');
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user =
        mode === 'login'
          ? await login(username, password)
          : await register({ username, password, email, role });
      if (user.role === 'responder' && next === '/') {
        router.push('/responder');
      } else if (user.role === 'admin' && next === '/') {
        router.push('/admin');
      } else {
        router.push(next);
      }
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          mode === 'login'
            ? 'Invalid username or password.'
            : 'Could not create account. Use a unique username and an 8+ character password.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='mx-auto max-w-md space-y-6'>
      <div className='card space-y-6 p-6'>
        <div>
          <h1 className='text-2xl font-semibold text-white'>{mode === 'login' ? 'Sign in' : 'Create account'}</h1>
          <p className='mt-1 text-sm text-slate-400'>
            {showDemoLogins
              ? 'Use a demo account or create your own to report or respond.'
              : 'Sign in or create an account to report or respond.'}
          </p>
        </div>

        {showDemoLogins && (
          <div className='flex flex-wrap gap-2'>
            <button type='button' className='btn-secondary px-3 py-1.5 text-xs' onClick={() => fillDemo('citizen1', 'demo1234')}>
              Citizen demo
            </button>
            <button type='button' className='btn-secondary px-3 py-1.5 text-xs' onClick={() => fillDemo('responder1', 'demo1234')}>
              Responder demo
            </button>
            <button type='button' className='btn-secondary px-3 py-1.5 text-xs' onClick={() => fillDemo('admin', 'admin1234')}>
              Admin demo
            </button>
          </div>
        )}

        <div className='flex rounded-full border border-white/10 p-1 text-sm'>
          <button
            type='button'
            className={`flex-1 rounded-full px-3 py-1.5 ${mode === 'login' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300'}`}
            onClick={() => setMode('login')}
          >
            Login
          </button>
          <button
            type='button'
            className={`flex-1 rounded-full px-3 py-1.5 ${mode === 'register' ? 'bg-cyan-400 text-slate-950' : 'text-slate-300'}`}
            onClick={() => setMode('register')}
          >
            Register
          </button>
        </div>

        <form className='space-y-3' onSubmit={onSubmit}>
          <label className='block space-y-1 text-sm text-slate-300'>
            Username
            <input className='field' value={username} onChange={(e) => setUsername(e.target.value)} required autoComplete='username' />
          </label>
          {mode === 'register' && (
            <>
              <label className='block space-y-1 text-sm text-slate-300'>
                Email (optional)
                <input className='field' type='email' value={email} onChange={(e) => setEmail(e.target.value)} autoComplete='email' />
              </label>
              <label className='block space-y-1 text-sm text-slate-300'>
                Role
                <select className='field' value={role} onChange={(e) => setRole(e.target.value as 'citizen' | 'responder')}>
                  <option value='citizen'>Citizen</option>
                  <option value='responder'>Responder</option>
                </select>
              </label>
            </>
          )}
          <label className='block space-y-1 text-sm text-slate-300'>
            Password
            <input
              className='field'
              type='password'
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={mode === 'register' ? 8 : undefined}
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
          {error && <p className='rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2 text-sm text-red-300'>{error}</p>}
          <button type='submit' disabled={loading} className='btn-primary w-full'>
            {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>
      </div>

      <p className='text-center text-sm text-slate-400'>
        <Link href='/' className='text-cyan-300 hover:underline'>
          Back to home
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className='text-slate-300'>Loading sign-in…</p>}>
      <LoginForm />
    </Suspense>
  );
}
