'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, Suspense, useState } from 'react';
import { login, register } from '../../lib/api';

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
      } else {
        router.push(next);
      }
    } catch {
      setError(
        mode === 'login'
          ? 'Invalid username or password.'
          : 'Could not create account. Use a unique username (8+ char password).'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='mx-auto max-w-md space-y-6 rounded-2xl border border-white/10 bg-slate-900/80 p-6'>
      <div>
        <h1 className='text-2xl font-semibold text-white'>{mode === 'login' ? 'Sign in' : 'Create account'}</h1>
        <p className='mt-1 text-sm text-slate-400'>
          Demo: <span className='text-slate-200'>citizen1 / demo1234</span> or{' '}
          <span className='text-slate-200'>responder1 / demo1234</span>
        </p>
      </div>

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
        <input
          className='w-full rounded-lg bg-slate-800 p-2.5 text-white'
          placeholder='Username'
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
        />
        {mode === 'register' && (
          <>
            <input
              className='w-full rounded-lg bg-slate-800 p-2.5 text-white'
              placeholder='Email (optional)'
              type='email'
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <select
              className='w-full rounded-lg bg-slate-800 p-2.5 text-white'
              value={role}
              onChange={(e) => setRole(e.target.value as 'citizen' | 'responder')}
            >
              <option value='citizen'>Citizen</option>
              <option value='responder'>Responder</option>
            </select>
          </>
        )}
        <input
          className='w-full rounded-lg bg-slate-800 p-2.5 text-white'
          placeholder='Password'
          type='password'
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          required
        />
        {error && <p className='text-sm text-red-400'>{error}</p>}
        <button
          type='submit'
          disabled={loading}
          className='w-full rounded-lg bg-cyan-400 px-4 py-2.5 font-semibold text-slate-950 disabled:opacity-60'
        >
          {loading ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
      </form>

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
    <Suspense fallback={<p className='text-slate-300'>Loading…</p>}>
      <LoginForm />
    </Suspense>
  );
}