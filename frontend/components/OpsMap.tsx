'use client';

import { useEffect } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { defaultCenter, isValidCoord, type LatLng } from '../lib/geo';

export type MapMarker = {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  tone?: 'incident' | 'responder' | 'hospital' | 'selected';
};

type OpsMapProps = {
  markers: MapMarker[];
  route?: [number, number][];
  center?: LatLng;
  onPick?: (coords: LatLng) => void;
  className?: string;
};

const markerColors: Record<NonNullable<MapMarker['tone']>, string> = {
  incident: '#f87171',
  responder: '#22d3ee',
  hospital: '#34d399',
  selected: '#fbbf24',
};

function createIcon(tone: NonNullable<MapMarker['tone']>) {
  const color = markerColors[tone];
  return L.divIcon({
    className: '',
    html: `<span style="display:block;width:16px;height:16px;border-radius:999px;background:${color};border:2px solid #fff;box-shadow:0 0 0 4px ${color}55"></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

function MapClickHandler({ onPick }: { onPick?: (coords: LatLng) => void }) {
  useMapEvents({
    click(event) {
      onPick?.({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    },
  });
  return null;
}

function FitToData({ markers, route }: { markers: MapMarker[]; route?: [number, number][] }) {
  const map = useMap();

  useEffect(() => {
    const points: [number, number][] = [
      ...markers
        .filter((marker) => isValidCoord(marker.latitude, marker.longitude))
        .map((marker) => [marker.latitude, marker.longitude] as [number, number]),
      ...(route || []),
    ];
    if (points.length === 0) {
      const fallback = defaultCenter();
      map.setView([fallback.latitude, fallback.longitude], 12);
      return;
    }
    if (points.length === 1) {
      map.setView(points[0], 14);
      return;
    }
    map.fitBounds(points, { padding: [28, 28] });
  }, [map, markers, route]);

  return null;
}

export default function OpsMap({ markers, route, center, onPick, className }: OpsMapProps) {
  const fallback = center && isValidCoord(center.latitude, center.longitude) ? center : defaultCenter();

  return (
    <div className={className || 'h-72 overflow-hidden rounded-2xl border border-white/10'}>
      <MapContainer
        center={[fallback.latitude, fallback.longitude]}
        zoom={12}
        scrollWheelZoom
        className='h-full w-full'
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
        />
        <MapClickHandler onPick={onPick} />
        <FitToData markers={markers} route={route} />
        {markers
          .filter((marker) => isValidCoord(marker.latitude, marker.longitude))
          .map((marker) => (
            <Marker
              key={marker.id}
              position={[marker.latitude, marker.longitude]}
              icon={createIcon(marker.tone || 'incident')}
            >
              <Popup>{marker.label}</Popup>
            </Marker>
          ))}
        {route && route.length > 1 && <Polyline positions={route} pathOptions={{ color: '#22d3ee', weight: 5 }} />}
      </MapContainer>
    </div>
  );
}
