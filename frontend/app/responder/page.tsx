'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, fetchProfile, getAccessToken, wsUrl, type AuthUser } from '../../lib/api';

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
    const ws = new WebSocket(wsUrl);
    ws.onmessage = (event) => {
      const payload = JSON.parse(event.data) as IncidentAlert;
      setAlerts((prev) => {
        if (prev.some((a) => a.incident_id === payload.incident_id)) return prev;
        return [payload, ...prev];
      });
    };
    return () => ws.close();
  }, []);

  const setPresence = useCallback(
    async (nextOnline: boolean) => {
      const applyCoords = (lat: number, lng: number) =>
        api.patch('/operations/responder-profile/', {
          is_online: nextOnline,
          current_latitude: lat,
          current_longitude: lng,
        });

      if (!nextOnline) {
        await api.patch('/operations/responder-profile/', { is_online: false });
        setOnline(false);
        setNote('You are offline.');
        return;
      }

      if (!navigator.geolocation) {
        setNote('Geolocation required to go online.');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          await applyCoords(pos.coords.latitude, pos.coords.longitude);
          setOnline(true);
          setNote('You are online and receiving incidents within 10 km.');
        },
        () => setNote('Allow location access to go online.')
      );
    },
    []
  );

  const accept = async (incidentId: number) => {
    setBusyId(incidentId);
    try {
      await api.post('/emergencies/responses/', { incident: incidentId, eta_minutes: 12 });
      setNote(`Accepted incident #${incidentId}.`);
      setAlerts((prev) => prev.filter((a) => a.incident_id !== incidentId));
    } catch {
      setNote('Could not accept incident.');
    } finally {
      setBusyId(null);
    }
  };

  if (!user) {
    return <p className='text-slate-300'>Loading…</p>;
  }

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <h2 className='text-2xl font-semibold text-white'>Responder console</h2>
        <span className='text-sm text-slate-400'>{user.username}</span>
      </div>

      <div className='flex flex-wrap gap-2'>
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
          onClick={() => setPresence(false)}
          disabled={!online}
          className='rounded-lg border border-white/20 px-3 py-2 text-sm text-white disabled:opacity-50'
        >
          Go offline
        </button>
        <span className={`self-center text-sm ${online ? 'text-emerald-300' : 'text-slate-400'}`}>
          {online ? 'Online' : 'Offline'}
        </span>
      </div>

      {note && <p className='text-sm text-cyan-200'>{note}</p>}

      <ul className='space-y-2'>
        {alerts.length === 0 && <li className='text-sm text-slate-400'>No live incidents yet.</li>}
        {alerts.map((alert) => {
          const near = alert.nearby_responders?.[0]?.distance_km;
          return (
          <li key={alert.incident_id} className='flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-900 p-3'>
            <span className='text-slate-100'>
              Incident #{alert.incident_id} · {alert.type}
              {near != null ? ` · ~${near} km` : ''}
            </span>
            <button
              type='button'
              disabled={busyId === alert.incident_id || user.role !== 'responder'}
              onClick={() => accept(alert.incident_id)}
              className='rounded-lg bg-cyan-400 px-3 py-1.5 text-sm font-semibold text-slate-950 disabled:opacity-50'
            >
              Accept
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