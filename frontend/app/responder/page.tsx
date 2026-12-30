'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import OpsMapLoader from '../../components/OpsMapLoader';
import type { MapMarker } from '../../components/OpsMap';
import {
  api,
  fetchProfile,
  getAccessToken,
  getErrorMessage,
  incidentSocketUrl,
  type AuthUser,
  type EmergencyResponse,
  type Hospital,
  type Incident,
  type ResponderProfile,
} from '../../lib/api';
import { fetchDrivingRoute, haversineKm, isValidCoord, navigationUrl, type LatLng, type RouteResult } from '../../lib/geo';

type IncidentAlert = {
  incident_id: number;
  type: string;
  event?: string;
  latitude?: number;
  longitude?: number;
  radius_km?: number;
  nearby_responders?: { responder_id: number; distance_km: number }[];
};

export default function ResponderPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [online, setOnline] = useState(false);
  const [position, setPosition] = useState<LatLng | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [activeResponse, setActiveResponse] = useState<EmergencyResponse | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [route, setRoute] = useState<RouteResult | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [note, setNote] = useState('');
  const [wsState, setWsState] = useState<'connecting' | 'live' | 'offline'>('connecting');

  const selectedIncident = incidents.find((incident) => incident.id === selectedId) || null;
  const activeIncident = activeResponse ? incidents.find((incident) => incident.id === activeResponse.incident) || null : null;

  const loadBoard = useCallback(async () => {
    try {
      const [incidentRes, hospitalRes, responseRes, profileRes] = await Promise.all([
        api.get<Incident[]>('/emergencies/incidents/'),
        api.get<Hospital[]>('/operations/hospitals/'),
        api.get<EmergencyResponse[]>('/emergencies/responses/'),
        api.get<ResponderProfile>('/operations/responder-profile/'),
      ]);
      setIncidents(incidentRes.data);
      setHospitals(hospitalRes.data);
      const openResponse = responseRes.data.find((item) => !['completed'].includes(item.status)) || null;
      setActiveResponse(openResponse);
      if (openResponse) setSelectedId(openResponse.incident);
      if (profileRes.data.current_latitude != null && profileRes.data.current_longitude != null) {
        setPosition({
          latitude: profileRes.data.current_latitude,
          longitude: profileRes.data.current_longitude,
        });
      }
      setOnline(profileRes.data.is_online);
    } catch (err) {
      setNote(getErrorMessage(err, 'Could not load the responder map.'));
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
    if (!user.is_verified_responder) {
      setNote('Your responder account is waiting for admin verification.');
      setWsState('offline');
      return;
    }
    loadBoard();
    const ws = new WebSocket(incidentSocketUrl());
    ws.onopen = () => setWsState('live');
    ws.onclose = () => setWsState('offline');
    ws.onerror = () => setWsState('offline');
    ws.onmessage = (event) => {
      const payload = JSON.parse(event.data) as IncidentAlert;
      if (payload.event === 'dispatch_escalated') {
        setNote(`Dispatch expanded to ${payload.radius_km} km for incident #${payload.incident_id}. Check the incident list for the alert.`);
      }
      setIncidents((prev) => {
        if (prev.some((incident) => incident.id === payload.incident_id)) return prev.map((incident) => incident.id === payload.incident_id ? { ...incident, dispatch_radius_km: payload.radius_km ?? incident.dispatch_radius_km } : incident);
        if (payload.latitude == null || payload.longitude == null) return prev;
        return [
          {
            id: payload.incident_id,
            reporter: 0,
            emergency_type: payload.type,
            description: '',
            latitude: payload.latitude,
            longitude: payload.longitude,
            status: 'new',
            created_at: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    };
    return () => ws.close();
  }, [user, loadBoard]);

  useEffect(() => {
    const target = selectedIncident || activeIncident;
    if (!position || !target || !isValidCoord(target.latitude, target.longitude)) {
      setRoute(null);
      return;
    }
    let cancelled = false;
    fetchDrivingRoute(position, { latitude: target.latitude, longitude: target.longitude })
      .then((result) => {
        if (!cancelled) setRoute(result);
      })
      .catch(() => {
        if (!cancelled) {
          const distanceKm = haversineKm(position, { latitude: target.latitude, longitude: target.longitude });
          setRoute({
            coordinates: [
              [position.latitude, position.longitude],
              [target.latitude, target.longitude],
            ],
            distanceKm,
            durationMin: Math.max(1, Math.round((distanceKm / 30) * 60)),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [position, selectedIncident, activeIncident]);

  const openIncidents = useMemo(
    () => incidents.filter((incident) => incident.status === 'new' || incident.id === activeResponse?.incident),
    [incidents, activeResponse]
  );

  const markers = useMemo(() => {
    const items: MapMarker[] = openIncidents.map((incident) => ({
      id: `incident-${incident.id}`,
      latitude: incident.latitude,
      longitude: incident.longitude,
      label: `Incident #${incident.id} · ${incident.emergency_type}`,
      tone: incident.id === selectedId ? 'selected' : 'incident',
    }));
    if (position) {
      items.push({
        id: 'me',
        latitude: position.latitude,
        longitude: position.longitude,
        label: 'Your location',
        tone: 'responder',
      });
    }
    hospitals.forEach((hospital) => {
      items.push({
        id: `hospital-${hospital.id}`,
        latitude: hospital.latitude,
        longitude: hospital.longitude,
        label: hospital.name,
        tone: 'hospital',
      });
    });
    return items;
  }, [openIncidents, position, hospitals, selectedId]);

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
        setPosition({ latitude: nextLat, longitude: nextLng });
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
      const eta = route?.durationMin || 12;
      const { data } = await api.post<EmergencyResponse>('/emergencies/responses/', { incident: incidentId, eta_minutes: eta });
      setActiveResponse(data);
      setSelectedId(incidentId);
      setIncidents((prev) => prev.map((incident) => (incident.id === incidentId ? { ...incident, status: 'accepted' } : incident)));
      setNote(`Accepted incident #${incidentId}. Follow the route to the scene.`);
    } catch (err) {
      setNote(getErrorMessage(err, 'Could not accept incident.'));
    } finally {
      setBusyId(null);
    }
  };

  const updateResponseStatus = async (status: string) => {
    if (!activeResponse) return;
    try {
      const { data } = await api.patch<EmergencyResponse>(`/emergencies/responses/${activeResponse.id}/`, { status });
      setActiveResponse(status === 'completed' ? null : data);
      setIncidents((prev) => prev.map((incident) => (incident.id === data.incident ? { ...incident, status } : incident)));
      setNote(status === 'completed' ? 'Incident marked completed.' : `Status updated to ${status.replace('_', ' ')}.`);
    } catch (err) {
      setNote(getErrorMessage(err, 'Could not update response status.'));
    }
  };

  if (!user) {
    return <p className='text-slate-300'>Checking your session…</p>;
  }

  const navTarget = selectedIncident || activeIncident;

  return (
    <div className='space-y-5'>
      <div className='flex flex-wrap items-end justify-between gap-2'>
        <div>
          <p className='text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300'>Field console</p>
          <h1 className='text-3xl font-semibold text-white'>Responder map</h1>
        </div>
        <span className='text-sm text-slate-400'>{user.username}</span>
      </div>

      {user.role !== 'responder' && (
        <p className='rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200'>
          Sign in with a responder account to go online and accept incidents.
        </p>
      )}

      {user.role === 'responder' && !user.is_verified_responder && (
        <p className='rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-200'>
          Your responder account is waiting for admin verification before you can go online.
        </p>
      )}

      <div className='card flex flex-wrap items-center gap-2 p-4'>
        <button
          type='button'
          onClick={() => setPresence(true)}
          disabled={user.role !== 'responder' || !user.is_verified_responder || online}
          className='rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50'
        >
          Go online
        </button>
        <button
          type='button'
          onClick={() => setPresence(true, 6.5244, 3.3792)}
          disabled={user.role !== 'responder' || !user.is_verified_responder || online}
          className='btn-secondary px-3 py-2 text-sm'
        >
          Go online in Lagos
        </button>
        <button type='button' onClick={() => setPresence(false)} disabled={!online} className='btn-secondary px-3 py-2 text-sm'>
          Go offline
        </button>
        <span className={`text-sm ${online ? 'text-emerald-300' : 'text-slate-400'}`}>{online ? 'Online' : 'Offline'}</span>
        <span className={`ml-auto text-xs ${wsState === 'live' ? 'text-cyan-300' : 'text-slate-500'}`}>Live feed: {wsState}</span>
      </div>

      <div className='grid gap-4 lg:grid-cols-[1.4fr_0.8fr]'>
        <OpsMapLoader className='h-[28rem] overflow-hidden rounded-2xl border border-white/10' markers={markers} route={route?.coordinates} center={position || undefined} />

        <div className='space-y-3'>
          {route && navTarget && (
            <div className='card space-y-3 p-4'>
              <p className='text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300'>Navigation</p>
              <p className='text-lg font-semibold text-white'>
                {route.distanceKm.toFixed(1)} km · about {route.durationMin} min
              </p>
              <p className='text-sm text-slate-300'>
                Route to incident #{navTarget.id} ({navTarget.emergency_type}).
              </p>
              <a
                className='btn-primary w-full'
                href={navigationUrl(position, { latitude: navTarget.latitude, longitude: navTarget.longitude })}
                target='_blank'
                rel='noreferrer'
              >
                Start navigation
              </a>
            </div>
          )}

          {activeResponse && activeIncident && (
            <div className='card space-y-2 p-4'>
              <p className='text-sm text-slate-300'>Active response #{activeResponse.id}</p>
              <div className='flex flex-wrap gap-2'>
                <button type='button' className='btn-secondary px-3 py-1.5 text-sm' onClick={() => updateResponseStatus('en_route')}>
                  En route
                </button>
                <button type='button' className='btn-secondary px-3 py-1.5 text-sm' onClick={() => updateResponseStatus('arrived')}>
                  Arrived
                </button>
                <button type='button' className='btn-primary px-3 py-1.5 text-sm' onClick={() => updateResponseStatus('completed')}>
                  Complete
                </button>
              </div>
            </div>
          )}

          {note && <p className='text-sm text-cyan-200'>{note}</p>}
        </div>
      </div>

      <ul className='space-y-2'>
        {openIncidents.length === 0 && <li className='card p-4 text-sm text-slate-400'>No live incidents yet.</li>}
        {openIncidents.map((incident) => {
          const distance =
            position && isValidCoord(incident.latitude, incident.longitude)
              ? haversineKm(position, { latitude: incident.latitude, longitude: incident.longitude })
              : null;
          return (
            <li key={incident.id} className='card flex flex-wrap items-center justify-between gap-2 p-4'>
              <button type='button' className='text-left text-slate-100' onClick={() => setSelectedId(incident.id)}>
                Incident #{incident.id} · {incident.emergency_type}{incident.dispatch_radius_km && incident.dispatch_radius_km > 10 ? ` · expanded to ${incident.dispatch_radius_km} km` : ''}
                {distance != null ? ` · ~${distance.toFixed(1)} km` : ''}
                {incident.status !== 'new' ? ` · ${incident.status.replace('_', ' ')}` : ''}
              </button>
              {incident.status === 'new' && (
                <button
                  type='button'
                  disabled={busyId === incident.id || user.role !== 'responder' || !user.is_verified_responder}
                  onClick={() => accept(incident.id)}
                  className='btn-primary px-3 py-1.5 text-sm'
                >
                  {busyId === incident.id ? 'Accepting…' : 'Accept'}
                </button>
              )}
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
