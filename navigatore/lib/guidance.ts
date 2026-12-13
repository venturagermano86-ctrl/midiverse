import { geometryPoints, haversine, remainingAhead, snapToPath } from "./geo";
import {
  alightNow,
  alightSoon,
  arrived,
  boardPhrase,
  offRoute,
  upcomingTurn,
  walkToStop,
} from "./phrases";
import type { Itinerary, LatLng, Leg, Place, StepInstruction } from "./types";
import { isRental, isTransit, isWalk } from "./types";

export type Cue = {
  id: string;
  text: string;
  kind: "turn" | "board" | "ride" | "alight" | "arrive" | "reroute" | "walk";
};

export type Fix = LatLng & { heading?: number | null; at: number };

function pathOf(leg: Leg): LatLng[] {
  const pts = geometryPoints(leg.legGeometry);
  if (pts.length) return pts;
  return [
    { lat: leg.from.lat, lon: leg.from.lon },
    { lat: leg.to.lat, lon: leg.to.lon },
  ];
}

function usefulSteps(leg: Leg): StepInstruction[] {
  return (leg.steps || []).filter((s) => s.relativeDirection !== "CONTINUE" || s.distance > 80);
}

function stepStart(step: StepInstruction, fallback: LatLng): LatLng {
  const pts = geometryPoints(step.polyline);
  return pts[0] || fallback;
}

export function transitStops(leg: Leg): Place[] {
  return [leg.from, ...(leg.intermediateStops || []), leg.to];
}

export function matchLeg(it: Itinerary, pos: LatLng): { index: number; off: number } {
  let best = { index: 0, off: Infinity };
  it.legs.forEach((leg, i) => {
    const snap = snapToPath(pos, pathOf(leg));
    const toEnd = haversine(pos, { lat: leg.to.lat, lon: leg.to.lon });
    const toStart = haversine(pos, { lat: leg.from.lat, lon: leg.from.lon });
    const off = Math.min(snap?.distance ?? Infinity, toEnd, toStart);
    if (off < best.off) best = { index: i, off };
  });
  return best;
}

function walkCue(leg: Leg, pos: LatLng, legIndex: number): Cue {
  const dest = { lat: leg.to.lat, lon: leg.to.lon };
  const toDest = haversine(pos, dest);
  if (toDest < 22) {
    return { id: `arrive-${legIndex}`, text: arrived(), kind: "arrive" };
  }
  const steps = usefulSteps(leg);
  for (const step of steps) {
    if (step.relativeDirection === "CONTINUE" || step.relativeDirection === "DEPART") continue;
    const start = stepStart(step, dest);
    const d = haversine(pos, start);
    if (d < 90) {
      return {
        id: `turn-${legIndex}-${step.relativeDirection}-${Math.round(start.lat * 1e4)}-${Math.round(start.lon * 1e4)}`,
        text: upcomingTurn(step.relativeDirection, d, step.streetName),
        kind: "turn",
      };
    }
  }
  const stopName = isTransitPlace(leg.to.name) ? leg.to.name : "la destinazione";
  return {
    id: `walk-${legIndex}-${Math.round(toDest / 40)}`,
    text: walkToStop(stopName, toDest),
    kind: "walk",
  };
}

function isTransitPlace(name: string): boolean {
  const n = (name || "").trim();
  return Boolean(n) && n !== "START" && n !== "END";
}

function rideCue(leg: Leg, pos: LatLng, legIndex: number): Cue {
  const toBoard = haversine(pos, { lat: leg.from.lat, lon: leg.from.lon });
  const toAlight = haversine(pos, { lat: leg.to.lat, lon: leg.to.lon });
  const stops = transitStops(leg);
  const ahead = remainingAhead(pos, stops);

  if (toBoard < 55 && ahead.length >= stops.length - 1) {
    return { id: `board-${legIndex}`, text: boardPhrase(leg), kind: "board" };
  }
  if (toAlight < 55) {
    return { id: `alight-now-${legIndex}`, text: alightNow(leg.to.name), kind: "alight" };
  }
  const remaining = Math.max(1, ahead.length);
  return {
    id: `ride-${legIndex}-${remaining}`,
    text: alightSoon(leg.to.name, remaining),
    kind: "ride",
  };
}

export function cueFor(it: Itinerary, pos: Fix, lastIndex: number): { cue: Cue | null; index: number; offRoute: boolean } {
  const lastLeg = it.legs[it.legs.length - 1];
  if (lastLeg && haversine(pos, { lat: lastLeg.to.lat, lon: lastLeg.to.lon }) < 22) {
    return { cue: { id: "arrive", text: arrived(), kind: "arrive" }, index: it.legs.length - 1, offRoute: false };
  }

  const match = matchLeg(it, pos);
  let index = match.index;
  if (index < lastIndex) index = lastIndex;
  const leg = it.legs[index];
  if (!leg) return { cue: null, index: lastIndex, offRoute: false };

  const threshold = isTransit(leg.mode) ? 120 : 55;
  const offRoute = match.off > threshold && match.index === index;

  if (offRoute && isWalk(leg.mode) && match.off > 80) {
    return {
      cue: { id: `reroute-${Math.round(pos.at / 8000)}`, text: offRoutePhrase(), kind: "reroute" },
      index,
      offRoute: true,
    };
  }

  const next = it.legs[index + 1];
  const nearEnd = haversine(pos, { lat: leg.to.lat, lon: leg.to.lon }) < (isTransit(leg.mode) ? 55 : 22);
  if (nearEnd && next) {
    index = index + 1;
  }

  const active = it.legs[index];
  if (!active) return { cue: null, index, offRoute: false };

  if (isTransit(active.mode)) {
    return { cue: rideCue(active, pos, index), index, offRoute: false };
  }
  if (isRental(active)) {
    const toStart = haversine(pos, { lat: active.from.lat, lon: active.from.lon });
    if (toStart < 50) {
      return { cue: { id: `rent-${index}`, text: boardPhrase(active), kind: "board" }, index, offRoute: false };
    }
    return { cue: walkCue(active, pos, index), index, offRoute: false };
  }
  return { cue: walkCue(active, pos, index), index, offRoute: false };
}

function offRoutePhrase(): string {
  return offRoute();
}

export function openingCue(it: Itinerary): Cue {
  const first = it.legs[0];
  if (!first) return { id: "go", text: "Partenza.", kind: "walk" };
  if (isTransit(first.mode) || isRental(first)) return { id: "open-0", text: boardPhrase(first), kind: "board" };
  const nextTransit = it.legs.find((l) => isTransit(l.mode) || isRental(l));
  if (nextTransit) {
    return {
      id: "open-walk-board",
      text: `${walkToStop(nextTransit.from.name, first.distance || 0)} Poi ${boardPhrase(nextTransit).replace(/^Sali/, "sali")}`,
      kind: "walk",
    };
  }
  return { id: "open-walk", text: walkToStop(first.to.name, first.distance || 0), kind: "walk" };
}
