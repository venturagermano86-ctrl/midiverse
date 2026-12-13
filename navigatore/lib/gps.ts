import { bearing, haversine, type LatLng } from "./geo";

export type Fix = LatLng & { heading?: number | null; accuracy?: number; at: number };

export function filterFix(prev: Fix | null, coords: GeolocationCoordinates, at = Date.now()): Fix | null {
  const next: LatLng = { lat: coords.latitude, lon: coords.longitude };
  const acc = coords.accuracy || 99;
  if (!Number.isFinite(next.lat) || !Number.isFinite(next.lon)) return prev;
  if (acc > 65 && prev) return { ...prev, accuracy: acc, at };
  if (!prev) {
    return { ...next, heading: coords.heading, accuracy: acc, at };
  }
  const dt = Math.max(0.2, (at - prev.at) / 1000);
  const jump = haversine(prev, next);
  const speed = jump / dt;
  const keep = speed > 42 && acc > 18;
  const sample = keep ? prev : next;
  const a = keep ? 0.12 : acc < 12 ? 0.55 : 0.38;
  const lat = prev.lat * (1 - a) + sample.lat * a;
  const lon = prev.lon * (1 - a) + sample.lon * a;
  const moved = haversine(prev, { lat, lon });
  const heading =
    Number.isFinite(coords.heading as number) && (coords.heading as number) >= 0
      ? coords.heading
      : moved > 2
        ? bearing(prev, { lat, lon })
        : prev.heading;
  return { lat, lon, heading, accuracy: acc, at };
}
