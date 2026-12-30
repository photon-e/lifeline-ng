'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, fetchProfile, getAccessToken, getErrorMessage, type Incident } from '../../../../lib/api';
import OpsMapLoader from '../../../../components/OpsMapLoader';

type TrackedIncident = Incident & {
  active_response: null | { status: string; eta_minutes: number; responder_name: string; responder_phone: string };
};

const steps = [
  { key: 'new', label: 'Alert sent' },
  { key: 'accepted', label: 'Responder assigned' },
  { key: 'en_route', label: 'Responder en route' },
  { key: 'arrived', label: 'Responder arrived' },
  { key: 'completed', label: 'Incident completed' },
];

export default function IncidentTrackingPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [incident, setIncident] = useState<TrackedIncident | null>(null);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get<TrackedIncident>(`/emergencies/incidents/${params.id}/`);
      setIncident(data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to refresh incident status.'));
    }
  }, [params.id]);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace(`/login?next=/emergency/track/${params.id}`);
      return;
    }
    fetchProfile().then((user) => {
      if (user.role !== 'citizen') router.replace('/responder');
      else refresh();
    }).catch(() => router.replace(`/login?next=/emergency/track/${params.id}`));
  }, [params.id, refresh, router]);

  useEffect(() => {
    const timer = window.setInterval(refresh, 5000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const currentStep = steps.findIndex((step) => step.key === incident?.status);

  return (
    <main className='mx-auto max-w-3xl space-y-5'>
      <header className='card border-red-400/20 bg-gradient-to-br from-red-950/80 to-slate-950 p-6'>
        <p className='text-xs font-bold uppercase tracking-[0.2em] text-red-300'>Lifeline NG · live incident</p>
        <h1 className='mt-2 text-3xl font-bold text-white'>Incident #{params.id}</h1>
        <p className='mt-2 text-slate-300'>Status refreshes automatically every five seconds.</p>
        {incident && <span className='mt-4 inline-flex rounded-full bg-white/10 px-3 py-1 text-sm font-semibold capitalize text-white'>{incident.status.replace('_', ' ')}</span>}
      </header>

      {error && <div role='alert' className='card border-amber-300/20 p-4 text-amber-200'>{error}</div>}
      {!incident && !error && <div className='card p-5 text-slate-300'>Loading incident details…</div>}

      {incident && <>
        <section className='card p-5' aria-label='Response progress'>
          <h2 className='text-lg font-semibold text-white'>Response progress</h2>
          <ol className='mt-4 space-y-3'>
            {steps.map((step, index) => {
              const done = currentStep >= index;
              return <li key={step.key} className={`flex items-center gap-3 text-sm ${done ? 'text-emerald-200' : 'text-slate-500'}`}><span className={`grid h-7 w-7 place-items-center rounded-full border text-xs font-bold ${done ? 'border-emerald-300 bg-emerald-400/15' : 'border-white/10'}`}>{done ? '✓' : index + 1}</span>{step.label}</li>;
            })}
          </ol>
        </section>

        <section className='card p-5'>
          {incident.active_response ? <>
            <h2 className='text-lg font-semibold text-white'>Responder assigned</h2>
            <p className='mt-3 text-white'>{incident.active_response.responder_name}</p>
            <p className='mt-1 text-sm capitalize text-slate-300'>Status: {incident.active_response.status.replace('_', ' ')}</p>
            {incident.active_response.status !== 'arrived' && <p className='mt-1 text-sm text-slate-300'>Estimated arrival: about {incident.active_response.eta_minutes} minutes</p>}
            <a className='btn-primary mt-4 w-fit' href={`tel:${incident.active_response.responder_phone}`}>Call responder</a>
          </> : <>
            <h2 className='text-lg font-semibold text-white'>Finding a responder</h2>
            <p className='mt-2 text-sm leading-6 text-slate-300'>Your alert is active. We’ll show responder details here as soon as someone accepts.</p>
            <p className='mt-3 rounded-xl bg-cyan-400/10 px-3 py-2 text-sm text-cyan-100'>Search radius: {incident.dispatch_radius_km ?? 10} km{(incident.dispatch_escalation_level ?? 0) > 0 ? ' · search expanded because no responder has accepted yet' : ''}</p>
          </>}
        </section>

        <section className='card overflow-hidden p-3'>
          <h2 className='px-2 pb-3 pt-1 text-lg font-semibold text-white'>Incident location</h2>
          <OpsMapLoader className='h-72 overflow-hidden rounded-2xl border border-white/10' center={{ latitude: incident.latitude, longitude: incident.longitude }} markers={[{ id: `incident-${incident.id}`, latitude: incident.latitude, longitude: incident.longitude, label: `Incident #${incident.id}`, tone: 'incident' }]} />
          <p className='px-2 pb-1 pt-3 text-sm text-slate-400'>{incident.emergency_type} · Reported {new Date(incident.created_at).toLocaleString()}</p>
        </section>
      </>}

      <div className='flex flex-wrap gap-3'><a className='btn-secondary' href='tel:112'>Call 112</a><Link href='/emergency' className='btn-secondary'>Report another emergency</Link></div>
      <p className='text-xs leading-5 text-slate-500'>If you are in immediate danger, call 112. Lifeline NG does not replace official emergency services.</p>
    </main>
  );
}
