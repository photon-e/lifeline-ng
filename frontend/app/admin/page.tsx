'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, fetchProfile, getAccessToken, getErrorMessage, type AuthUser, type Incident, type ResponderAdmin } from '../../lib/api';

type Analytics = {
  total_incidents: number;
  status_breakdown: { status: string; count: number }[];
  type_breakdown: { emergency_type: string; count: number }[];
};

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [responders, setResponders] = useState<ResponderAdmin[]>([]);
  const [error, setError] = useState('');
  const [busyResponder, setBusyResponder] = useState<number | null>(null);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace('/login?next=/admin');
      return;
    }
    fetchProfile()
      .then(async (profile) => {
        setUser(profile);
        if (profile.role !== 'admin') {
          setError('Admin access is required to view operations.');
          return;
        }
        const [analyticsRes, incidentsRes, respondersRes] = await Promise.all([
          api.get<Analytics>('/analytics/admin/'),
          api.get<Incident[]>('/emergencies/incidents/'),
          api.get<ResponderAdmin[]>('/operations/responders/'),
        ]);
        setAnalytics(analyticsRes.data);
        setIncidents(incidentsRes.data);
        setResponders(respondersRes.data);
      })
      .catch((err) => {
        if (!getAccessToken()) {
          router.replace('/login?next=/admin');
          return;
        }
        setError(getErrorMessage(err, 'Could not load admin data.'));
      });
  }, [router]);

  const setVerified = async (responder: ResponderAdmin, verified: boolean) => {
    setBusyResponder(responder.user);
    try {
      const { data } = await api.patch<ResponderAdmin>(`/operations/responders/${responder.user}/`, {
        is_verified_responder: verified,
      });
      setResponders((current) => current.map((item) => (item.user === data.user ? data : item)));
    } catch (err) {
      setError(getErrorMessage(err, 'Could not update responder verification.'));
    } finally {
      setBusyResponder(null);
    }
  };

  if (!user && !error) {
    return <p className='text-slate-300'>Loading operations…</p>;
  }

  return (
    <div className='space-y-6'>
      <div>
        <p className='text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300'>Operations</p>
        <h1 className='text-3xl font-semibold text-white'>Admin dashboard</h1>
        <p className='mt-1 text-sm text-slate-400'>Monitor incidents, status mix, and recent reports.</p>
      </div>

      {error && (
        <div className='card space-y-3 p-5'>
          <p className='text-amber-200'>{error}</p>
          <Link href='/login?next=/admin' className='btn-primary w-fit'>
            Sign in as admin
          </Link>
        </div>
      )}

      {analytics && (
        <>
          <div className='grid gap-4 md:grid-cols-3'>
            <article className='card p-5'>
              <p className='text-sm text-slate-400'>Total incidents</p>
              <p className='mt-1 text-3xl font-bold text-white'>{analytics.total_incidents}</p>
            </article>
            <article className='card p-5'>
              <p className='text-sm text-slate-400'>Open / new</p>
              <p className='mt-1 text-3xl font-bold text-white'>
                {analytics.status_breakdown.find((item) => item.status === 'new')?.count || 0}
              </p>
            </article>
            <article className='card p-5'>
              <p className='text-sm text-slate-400'>Accepted</p>
              <p className='mt-1 text-3xl font-bold text-white'>
                {analytics.status_breakdown.find((item) => item.status === 'accepted')?.count || 0}
              </p>
            </article>
          </div>

          <div className='grid gap-4 md:grid-cols-2'>
            <section className='card p-5'>
              <h2 className='text-lg font-semibold text-white'>By status</h2>
              <ul className='mt-3 space-y-2 text-sm text-slate-300'>
                {analytics.status_breakdown.map((item) => (
                  <li key={item.status} className='flex justify-between'>
                    <span className='capitalize'>{item.status.replace('_', ' ')}</span>
                    <span>{item.count}</span>
                  </li>
                ))}
              </ul>
            </section>
            <section className='card p-5'>
              <h2 className='text-lg font-semibold text-white'>By type</h2>
              <ul className='mt-3 space-y-2 text-sm text-slate-300'>
                {analytics.type_breakdown.map((item) => (
                  <li key={item.emergency_type} className='flex justify-between'>
                    <span className='capitalize'>{item.emergency_type}</span>
                    <span>{item.count}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className='card overflow-hidden'>
            <div className='border-b border-white/10 px-5 py-3'>
              <h2 className='text-lg font-semibold text-white'>Responders</h2>
            </div>
            <ul className='divide-y divide-white/10'>
              {responders.length === 0 && <li className='px-5 py-4 text-sm text-slate-400'>No responder profiles yet.</li>}
              {responders.map((responder) => (
                <li key={responder.id} className='flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm'>
                  <span className='text-slate-100'>
                    {responder.username}
                    {responder.certification_id ? ` · ${responder.certification_id}` : ''}
                    {responder.is_online ? ' · online' : ''}
                  </span>
                  <button
                    type='button'
                    className={responder.is_verified_responder ? 'btn-secondary px-3 py-1.5 text-xs' : 'btn-primary px-3 py-1.5 text-xs'}
                    disabled={busyResponder === responder.user}
                    onClick={() => setVerified(responder, !responder.is_verified_responder)}
                  >
                    {responder.is_verified_responder ? 'Revoke verification' : 'Verify responder'}
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <section className='card overflow-hidden'>
            <div className='border-b border-white/10 px-5 py-3'>
              <h2 className='text-lg font-semibold text-white'>Recent incidents</h2>
            </div>
            <ul className='divide-y divide-white/10'>
              {incidents.length === 0 && <li className='px-5 py-4 text-sm text-slate-400'>No incidents yet.</li>}
              {incidents.slice(0, 12).map((incident) => (
                <li key={incident.id} className='flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm'>
                  <span className='text-slate-100'>
                    #{incident.id} · {incident.emergency_type}
                  </span>
                  <span className='capitalize text-slate-400'>{incident.status.replace('_', ' ')}</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
