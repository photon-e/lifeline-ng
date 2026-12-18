'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, fetchProfile, getAccessToken, type AuthUser } from '../../lib/api';

const types = ['accident', 'fire', 'medical', 'pregnancy', 'violence'];

export default function EmergencyPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [form, setForm] = useState({ emergency_type: 'medical', description: '', latitude: '', longitude: '' });
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace('/login?next=/emergency');
      return;
    }
    fetchProfile()
      .then(setUser)
      .catch(() => router.replace('/login?next=/emergency'));
  }, [router]);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setMessage('Geolocation is not available in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          latitude: pos.coords.latitude.toFixed(6),
          longitude: pos.coords.longitude.toFixed(6),
        }));
        setMessage('Location captured.');
      },
      () => setMessage('Could not read location. Allow permission or enter coordinates manually.')
    );
  };

  const submit = async () => {
    const lat = Number(form.latitude);
    const lng = Number(form.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      setMessage('Add your location before reporting.');
      setStatus('error');
      return;
    }
    setStatus('loading');
    setMessage('');
    try {
      const { data } = await api.post('/emergencies/incidents/', {
        emergency_type: form.emergency_type,
        description: form.description,
        latitude: lat,
        longitude: lng,
      });
      setStatus('success');
      setMessage(`Incident #${data.id} reported. Nearby responders have been notified.`);
    } catch {
      setStatus('error');
      setMessage('Report failed. Sign in again and retry.');
    }
  };

  if (!user) {
    return <p className='text-slate-300'>Loading…</p>;
  }

  return (
    <div className='mx-auto max-w-lg space-y-4'>
      <div className='flex items-center justify-between'>
        <h2 className='text-2xl font-semibold text-white'>SOS</h2>
        <span className='text-sm text-slate-400'>Signed in as {user.username}</span>
      </div>

      <div className='grid gap-2 sm:grid-cols-2'>
        <button
          type='button'
          onClick={useMyLocation}
          className='rounded-full bg-red-600 px-4 py-3 text-lg font-bold text-white animate-pulse'
        >
          Use my location
        </button>
        <button
          type='button'
          onClick={() => setForm((f) => ({ ...f, latitude: '6.5250', longitude: '3.3800' }))}
          className='rounded-full border border-white/20 px-4 py-3 text-sm font-semibold text-white'
        >
          Demo: Lagos coords
        </button>
      </div>

      <div className='grid gap-2'>
        <select
          className='rounded-lg bg-slate-800 p-2.5 text-white'
          value={form.emergency_type}
          onChange={(e) => setForm({ ...form, emergency_type: e.target.value })}
        >
          {types.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <div className='grid grid-cols-2 gap-2'>
          <input
            placeholder='Latitude'
            className='rounded-lg bg-slate-800 p-2.5 text-white'
            value={form.latitude}
            onChange={(e) => setForm({ ...form, latitude: e.target.value })}
          />
          <input
            placeholder='Longitude'
            className='rounded-lg bg-slate-800 p-2.5 text-white'
            value={form.longitude}
            onChange={(e) => setForm({ ...form, longitude: e.target.value })}
          />
        </div>
        <textarea
          placeholder='What happened? (optional)'
          className='min-h-24 rounded-lg bg-slate-800 p-2.5 text-white'
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <button
          type='button'
          onClick={submit}
          disabled={status === 'loading'}
          className='rounded-lg bg-emerald-500 px-4 py-2.5 font-semibold text-slate-950 disabled:opacity-60'
        >
          {status === 'loading' ? 'Sending…' : 'Report emergency'}
        </button>
      </div>

      {message && (
        <p className={`text-sm ${status === 'error' ? 'text-red-400' : 'text-emerald-300'}`}>{message}</p>
      )}

      <p className='text-sm text-slate-400'>
        Responders must be online within 10 km.{' '}
        <Link href='/login' className='text-cyan-300 hover:underline'>
          Switch account
        </Link>
      </p>
    </div>
  );
}