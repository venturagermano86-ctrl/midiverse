import type { EncodedPolyline, LatLng, Place } from "./types";

export type { LatLng };

const R = 6371000;

export function decodePolyline(encoded: string, precision = 6): LatLng[] {
  const factor = 10 ** precision;
  const path: LatLng[] = [];
  let index = 0;
  let lat = 0;
  let lon = 0;
  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let b: number;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    const dlat = result & 1 ? ~(result >> 1) : result >> 1;
    lat += dlat;
    result = 0;
    shift = 0;
    do {
      b = encoded.charCodeAt(index++) - 63;
      result |= (b & 31) << shift;
      shift += 5;
    } while (b >= 32);
    const dlon = result & 1 ? ~(result >> 1) : result >> 1;
    lon += dlon;
    path.push({ lat: lat / factor, lon: lon / factor });
  }
  return path;
}

export function geometryPoints(geom?: EncodedPolyline | null): LatLng[] {
  if (!geom?.points) return [];
  return decodePolyline(geom.points, geom.precision || 6);
}

export function haversine(a: LatLng, b: LatLng): number {
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bearing(a: LatLng, b: LatLng): number {
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(la2);
  const x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export type Snap = {
  distance: number;
  along: number;
  total: number;
  point: LatLng;
  index: number;
};

export function snapToPath(pos: LatLng, path: LatLng[]): Snap | null {
  if (path.length === 0) return null;
  if (path.length === 1) {
    return { distance: haversine(pos, path[0]), along: 0, total: 0, point: path[0], index: 0 };
  }
  let best: Snap | null = null;
  let walked = 0;
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) total += haversine(path[i], path[i + 1]);
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i];
    const b = path[i + 1];
    const seg = haversine(a, b) || 1e-6;
    const t = Math.max(0, Math.min(1, projectT(pos, a, b)));
    const point = {
      lat: a.lat + (b.lat - a.lat) * t,
      lon: a.lon + (b.lon - a.lon) * t,
    };
    const distance = haversine(pos, point);
    const along = walked + t * seg;
    if (!best || distance < best.distance) {
      best = { distance, along, total, point, index: i };
    }
    walked += seg;
  }
  return best;
}

function projectT(p: LatLng, a: LatLng, b: LatLng): number {
  const ax = a.lon;
  const ay = a.lat;
  const vx = b.lon - ax;
  const vy = b.lat - ay;
  const wx = p.lon - ax;
  const wy = p.lat - ay;
  const mag = vx * vx + vy * vy;
  if (mag < 1e-18) return 0;
  return (wx * vx + wy * vy) / mag;
}

export function remainingAhead(pos: LatLng, stops: Place[]): Place[] {
  if (stops.length === 0) return [];
  const path = stops.map((s) => ({ lat: s.lat, lon: s.lon }));
  const snap = snapToPath(pos, path);
  if (!snap) return stops;
  const ahead: Place[] = [];
  let walked = 0;
  for (let i = 0; i < stops.length; i++) {
    if (i > 0) walked += haversine(path[i - 1], path[i]);
    if (walked + 25 >= snap.along) ahead.push(stops[i]);
  }
  return ahead.length ? ahead : [stops[stops.length - 1]];
}

export function formatMeters(m: number): string {
  if (m < 25) return "adesso";
  if (m < 1000) return `${Math.round(m / 10) * 10} metri`;
  const km = m / 1000;
  return km >= 10 ? `${Math.round(km)} chilometri` : `${km.toFixed(1).replace(".", ",")} chilometri`;
}

export function formatDuration(sec: number): string {
  const m = Math.max(1, Math.round(sec / 60));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

export function clock(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
}
