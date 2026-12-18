'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, fetchProfile, getAccessToken, getErrorMessage, wsUrl, type AuthUser, type Incident } from '../../lib/api';

type IncidentAlert = {
  incident_id: number;
  type: string;
  nearby_responders?: { responder_id: number; distance_km: number }[];
};

export default function ResponderPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [online, setOnline] = useState(false);
  const [alerts, setAlerts] = useState<IncidentAlert[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [wsState, setWsState] = useState<'connecting' | 'live' | 'offline'>('connecting');

  const loadOpenIncidents = useCallback(async () => {
    try {
      const { data } = await api.get<Incident[]>('/emergencies/incidents/');
      const open = data
        .filter((incident) => incident.status === 'new')
        .map((incident) => ({ incident_id: incident.id, type: incident.emergency_type }));
      setAlerts((prev) => {
        const merged = [...prev];
        for (const item of open) {
          if (!merged.some((alert) => alert.incident_id === item.incident_id)) merged.push(item);
        }
        return merged;
      });
    } catch (err) {
      setNote(getErrorMessage(err, 'Could not load open incidents.'));
    }
  }, []);

  useEffect(() => {
    if (!getAccessToken()) {
      router.replace('/login?next=/responder');
      return;
    }
    fetchProfile()
      .then((profile) => {
        if (profile.role !== 'responder') {
          setNote('This console is for responder accounts only.');
        }
        setUser(profile);
      })
      .catch(() => router.replace('/login?next=/responder'));
  }, [router]);

  useEffect(() => {
    if (!user || user.role !== 'responder') return;
    loadOpenIncidents();
    const ws = new WebSocket(wsUrl);
    ws.onopen = () => setWsState('live');
    ws.onclose = () => setWsState('offline');
    ws.onerror = () => setWsState('offline');
    ws.onmessage = (event) => {
      const payload = JSON.parse(event.data) as IncidentAlert;
      setAlerts((prev) => {
        if (prev.some((alert) => alert.incident_id === payload.incident_id)) return prev;
        return [payload, ...prev];
      });
    };
    return () => ws.close();
  }, [user, loadOpenIncidents]);

  const setPresence = useCallback(async (nextOnline: boolean, lat?: number, lng?: number) => {
    try {
      if (!nextOnline) {
        await api.patch('/operations/responder-profile/', { is_online: false });
        setOnline(false);
        setNote('You are offline.');
        return;
      }

      const applyCoords = async (nextLat: number, nextLng: number) => {
        await api.patch('/operations/responder-profile/', {
          is_online: true,
          current_latitude: nextLat,
          current_longitude: nextLng,
        });
        setOnline(true);
        setNote('You are online and receiving incidents within 10 km.');
      };

      if (lat != null && lng != null) {
        await applyCoords(lat, lng);
        return;
      }

      if (!navigator.geolocation) {
        setNote('Geolocation required to go online. Use demo Lagos coords if needed.');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            await applyCoords(pos.coords.latitude, pos.coords.longitude);
          } catch (err) {
            setNote(getErrorMessage(err, 'Could not go online.'));
          }
        },
        () => setNote('Allow location access to go online, or use demo Lagos coords.')
      );
    } catch (err) {
      setNote(getErrorMessage(err, 'Could not update availability.'));
    }
  }, []);

  const accept = async (incidentId: number) => {
    setBusyId(incidentId);
    try {
      await api.post('/emergencies/responses/', { incident: incidentId, eta_minutes: 12 });
      setNote(`Accepted incident #${incidentId}.`);
      setAlerts((prev) => prev.filter((alert) => alert.incident_id !== incidentId));
    } catch (err) {
      setNote(getErrorMessage(err, 'Could not accept incident.'));
    } finally {
      setBusyId(null);
    }
  };

  if (!user) {
    return <p className='text-slate-300'>Checking your session…</p>;
  }

  return (
    <div className='space-y-5'>
      <div className='flex flex-wrap items-end justify-between gap-2'>
        <div>
          <p className='text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300'>Field console</p>
          <h1 className='text-3xl font-semibold text-white'>Responder</h1>
        </div>
        <span className='text-sm text-slate-400'>{user.username}</span>
      </div>

      {user.role !== 'responder' && (
        <p className='rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200'>
          Sign in with a responder account to go online and accept incidents.
        </p>
      )}

      <div className='card flex flex-wrap items-center gap-2 p-4'>
        <button
          type='button'
          onClick={() => setPresence(true)}
          disabled={user.role !== 'responder' || online}
          className='rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50'
        >
          Go online
        </button>
        <button
          type='button'
          onClick={() => setPresence(true, 6.5244, 3.3792)}
          disabled={user.role !== 'responder' || online}
          className='btn-secondary px-3 py-2 text-sm'
        >
          Go online in Lagos
        </button>
        <button
          type='button'
          onClick={() => setPresence(false)}
          disabled={!online}
          className='btn-secondary px-3 py-2 text-sm'
        >
          Go offline
        </button>
        <span className={`text-sm ${online ? 'text-emerald-300' : 'text-slate-400'}`}>{online ? 'Online' : 'Offline'}</span>
        <span className={`ml-auto text-xs ${wsState === 'live' ? 'text-cyan-300' : 'text-slate-500'}`}>
          Live feed: {wsState}
        </span>
      </div>

      {note && <p className='text-sm text-cyan-200'>{note}</p>}

      <ul className='space-y-2'>
        {alerts.length === 0 && <li className='card p-4 text-sm text-slate-400'>No live incidents yet.</li>}
        {alerts.map((alert) => {
          const near = alert.nearby_responders?.[0]?.distance_km;
          return (
            <li key={alert.incident_id} className='card flex flex-wrap items-center justify-between gap-2 p-4'>
              <span className='text-slate-100'>
                Incident #{alert.incident_id} · {alert.type}
                {near != null ? ` · ~${near} km` : ''}
              </span>
              <button
                type='button'
                disabled={busyId === alert.incident_id || user.role !== 'responder'}
                onClick={() => accept(alert.incident_id)}
                className='btn-primary px-3 py-1.5 text-sm'
              >
                {busyId === alert.incident_id ? 'Accepting…' : 'Accept'}
              </button>
            </li>
          );
        })}
      </ul>

      <p className='text-sm text-slate-400'>
        <Link href='/login' className='text-cyan-300 hover:underline'>
          Sign in as another user
        </Link>
      </p>
    </div>
  );
}
