'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import OpsMapLoader from '../../components/OpsMapLoader';
import { api, fetchProfile, getAccessToken, getErrorMessage, type AuthUser } from '../../lib/api';
import { coordsFromInputs } from '../../lib/geo';

const types = [
  { id: 'medical', label: 'Medical' },
  { id: 'accident', label: 'Accident' },
  { id: 'fire', label: 'Fire' },
  { id: 'pregnancy', label: 'Pregnancy' },
  { id: 'violence', label: 'Violence' },
];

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

  const selectedPoint = useMemo(
    () => coordsFromInputs(form.latitude, form.longitude),
    [form.latitude, form.longitude]
  );

  const setPoint = (latitude: number, longitude: number) => {
    setForm((current) => ({
      ...current,
      latitude: latitude.toFixed(6),
      longitude: longitude.toFixed(6),
    }));
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setMessage('Geolocation is not available in this browser.');
      setStatus('error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPoint(pos.coords.latitude, pos.coords.longitude);
        setMessage('Location captured. You can drag the pin by tapping the map.');
        setStatus('idle');
      },
      () => {
        setMessage('Could not read location. Allow permission or tap the map.');
        setStatus('error');
      }
    );
  };

  const submit = async () => {
    const point = coordsFromInputs(form.latitude, form.longitude);
    if (!point) {
      setMessage('Add your location on the map before reporting.');
      setStatus('error');
      return;
    }
    setStatus('loading');
    setMessage('');
    try {
      const { data } = await api.post('/emergencies/incidents/', {
        emergency_type: form.emergency_type,
        description: form.description,
        latitude: point.latitude,
        longitude: point.longitude,
      });
      setStatus('success');
      setMessage(`Incident #${data.id} reported. Opening live tracking…`);
      router.push(`/emergency/track/${data.id}`);
    } catch (err) {
      setStatus('error');
      setMessage(getErrorMessage(err, 'Report failed. Sign in again and retry.'));
    }
  };

  if (!user) {
    return <p className='text-slate-300'>Checking your session…</p>;
  }

  return (
    <div className='mx-auto max-w-3xl space-y-5'>
      <div className='flex flex-wrap items-end justify-between gap-2'>
        <div>
          <p className='text-xs font-semibold uppercase tracking-[0.2em] text-red-300'>Emergency</p>
          <h1 className='text-3xl font-semibold text-white'>Request help</h1>
        </div>
        <span className='text-sm text-slate-400'>Signed in as {user.username}</span>
      </div>

      <div className='card space-y-4 p-5'>
        <div>
          <p className='mb-2 text-sm text-slate-300'>Tap the map to set the emergency location.</p>
          <OpsMapLoader
            className='h-80 overflow-hidden rounded-2xl border border-white/10'
            center={selectedPoint || undefined}
            onPick={(coords) => {
              setPoint(coords.latitude, coords.longitude);
              setMessage('Location pinned on the map.');
              setStatus('idle');
            }}
            markers={
              selectedPoint
                ? [{ id: 'sos', latitude: selectedPoint.latitude, longitude: selectedPoint.longitude, label: 'Emergency location', tone: 'selected' }]
                : []
            }
          />
        </div>

        <div className='grid gap-2 sm:grid-cols-2'>
          <button type='button' onClick={useMyLocation} className='rounded-full bg-red-600 px-4 py-3 text-lg font-bold text-white'>
            Use my location
          </button>
          <button type='button' onClick={() => setPoint(6.525, 3.38)} className='btn-secondary'>
            Demo: Lagos coords
          </button>
        </div>

        <div className='grid grid-cols-2 gap-2 sm:grid-cols-5'>
          {types.map((type) => (
            <button
              key={type.id}
              type='button'
              onClick={() => setForm({ ...form, emergency_type: type.id })}
              className={`rounded-xl border px-3 py-2 text-sm ${
                form.emergency_type === type.id
                  ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                  : 'border-white/10 bg-slate-950/50 text-slate-200'
              }`}
            >
              {type.label}
            </button>
          ))}
        </div>

        <div className='grid grid-cols-2 gap-2'>
          <label className='space-y-1 text-sm text-slate-300'>
            Latitude
            <input className='field' value={form.latitude} onChange={(e) => setForm({ ...form, latitude: e.target.value })} />
          </label>
          <label className='space-y-1 text-sm text-slate-300'>
            Longitude
            <input className='field' value={form.longitude} onChange={(e) => setForm({ ...form, longitude: e.target.value })} />
          </label>
        </div>

        <label className='block space-y-1 text-sm text-slate-300'>
          What happened? (optional)
          <textarea
            className='field min-h-24'
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>

        <button type='button' onClick={submit} disabled={status === 'loading'} className='btn-primary w-full bg-emerald-400 hover:bg-emerald-300'>
          {status === 'loading' ? 'Sending…' : 'Report emergency'}
        </button>

        {message && (
          <p className={`rounded-xl px-3 py-2 text-sm ${status === 'error' ? 'bg-red-500/10 text-red-300' : 'bg-emerald-500/10 text-emerald-300'}`}>
            {message}
          </p>
        )}
      </div>

      <p className='text-sm text-slate-400'>
        Responders must be online within 10 km.{' '}
        <Link href='/login' className='text-cyan-300 hover:underline'>
          Switch account
        </Link>
      </p>
    </div>
  );
}
