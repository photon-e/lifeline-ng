export type LatLng = {
  latitude: number;
  longitude: number;
};

export type RouteResult = {
  coordinates: [number, number][];
  distanceKm: number;
  durationMin: number;
};

const LAGOS: LatLng = { latitude: 6.5244, longitude: 3.3792 };

export function defaultCenter(): LatLng {
  return LAGOS;
}

export function parseCoord(value: string | number | null | undefined): number | null {
  if (value == null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function isValidCoord(latitude: number, longitude: number) {
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

export function coordsFromInputs(latitudeValue: string, longitudeValue: string): LatLng | null {
  const latitude = parseCoord(latitudeValue);
  const longitude = parseCoord(longitudeValue);
  if (latitude == null || longitude == null || !isValidCoord(latitude, longitude)) return null;
  return { latitude, longitude };
}

export function haversineKm(from: LatLng, to: LatLng) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(to.latitude - from.latitude);
  const dLng = toRad(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(from.latitude)) * Math.cos(toRad(to.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function navigationUrl(from: LatLng | null, to: LatLng) {
  const destination = `${to.latitude},${to.longitude}`;
  if (from && isValidCoord(from.latitude, from.longitude)) {
    return `https://www.google.com/maps/dir/?api=1&origin=${from.latitude},${from.longitude}&destination=${destination}&travelmode=driving`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}&travelmode=driving`;
}

export async function fetchDrivingRoute(from: LatLng, to: LatLng): Promise<RouteResult> {
  const url = `https://router.project-osrm.org/route/v1/driving/${from.longitude},${from.latitude};${to.longitude},${to.latitude}?overview=full&geometries=geojson`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not load a driving route.');
  }
  const data = (await response.json()) as {
    routes?: { distance: number; duration: number; geometry: { coordinates: [number, number][] } }[];
  };
  const route = data.routes?.[0];
  if (!route) {
    throw new Error('No driving route was found.');
  }
  return {
    coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
    distanceKm: route.distance / 1000,
    durationMin: Math.max(1, Math.round(route.duration / 60)),
  };
}
