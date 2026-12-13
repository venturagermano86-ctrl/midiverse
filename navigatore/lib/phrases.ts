import type { Direction, Leg } from "./types";
import { isTransit, isWalk } from "./types";
import { formatMeters } from "./geo";

export function vehicleWord(mode: string, name?: string | null, formFactor?: string | null): string {
  const m = mode.toUpperCase();
  const line = (name || "").trim();
  const ff = (formFactor || "").toUpperCase();
  if (m === "RENTAL" || m === "BIKE" || ff) {
    if (ff.includes("CAR") || ff.includes("AUTO")) return "un'auto in sharing";
    if (ff.includes("SCOOTER")) return "un monopattino in sharing";
    if (ff.includes("MOPED")) return "uno scooter in sharing";
    if (m === "RENTAL" || m === "BIKE" || ff.includes("BICYCLE")) return "una bici in sharing";
  }
  if (m === "CAR") return "l'auto";
  if (m === "BUS" || m === "COACH" || m === "TROLLEYBUS") return line ? `il bus ${line}` : "il bus";
  if (m === "TRAM") return line ? `il tram ${line}` : "il tram";
  if (m === "SUBWAY" || m === "METRO") return line ? `la metro ${line}` : "la metro";
  if (m === "FERRY") return "il traghetto";
  if (m === "FUNICULAR" || m === "CABLE_CAR" || m === "AERIAL_LIFT") return line ? `la funicolare ${line}` : "la funicolare";
  if (m === "SUBURBAN") return line ? `il trenino ${line}` : "il trenino / passante";
  if (m === "REGIONAL_RAIL" || m === "REGIONAL_FAST_RAIL") return line ? `il treno regionale ${line}` : "il treno regionale";
  if (m.includes("RAIL")) return line ? `il treno ${line}` : "il treno";
  return line ? line : "il mezzo";
}

export function turnPhrase(dir: Direction, street?: string): string {
  const via = street?.trim() ? ` in ${street}` : "";
  switch (dir) {
    case "LEFT":
    case "HARD_LEFT":
      return `gira a sinistra${via}`;
    case "SLIGHTLY_LEFT":
      return `tieni la sinistra${via}`;
    case "RIGHT":
    case "HARD_RIGHT":
      return `gira a destra${via}`;
    case "SLIGHTLY_RIGHT":
      return `tieni la destra${via}`;
    case "UTURN_LEFT":
    case "UTURN_RIGHT":
      return "fai inversione";
    case "CIRCLE_CLOCKWISE":
    case "CIRCLE_COUNTERCLOCKWISE":
      return "entra in rotonda";
    case "STAIRS":
      return "prendi le scale";
    case "ELEVATOR":
      return "prendi l'ascensore";
    case "DEPART":
      return street?.trim() ? `parti su ${street}` : "parti";
    default:
      return street?.trim() ? `continua dritto su ${street}` : "continua dritto";
  }
}

export function upcomingTurn(dir: Direction, meters: number, street?: string): string {
  const action = turnPhrase(dir, street);
  if (meters < 28) return capitalize(action);
  return `Tra ${formatMeters(meters)} ${action}`;
}

export function boardPhrase(leg: Leg): string {
  const v = vehicleWord(leg.mode, leg.displayName || leg.routeShortName || leg.rental?.systemName, leg.rental?.formFactor);
  const dest = (leg.headsign || leg.to.name || "").trim();
  const stop = nicePlace(leg.from.name);
  const dir = dest ? ` direzione ${dest}` : "";
  if (leg.mode.toUpperCase() === "RENTAL" || leg.rental) {
    const drop = leg.rental?.toStationName ? ` lascialo a ${leg.rental.toStationName}.` : "";
    return `Prendi ${v} verso ${nicePlace(leg.to.name)}.${drop}`;
  }
  return `Sali a ${stop}. Prendi ${v}${dir}.`;
}

export function alightSoon(stopName: string, remainingStops: number): string {
  const stop = nicePlace(stopName);
  if (remainingStops <= 1) return `Prossima fermata: scendi. ${stop}.`;
  if (remainingStops === 2) return `Manca una fermata, poi scendi a ${stop}.`;
  return `Mancano ${remainingStops - 1} fermate. Scendi a ${stop}.`;
}

export function alightNow(stopName: string): string {
  return `Scendi qui. ${nicePlace(stopName)}.`;
}

export function walkToStop(stopName: string, meters: number): string {
  return `A piedi verso ${nicePlace(stopName)}, ${formatMeters(meters)}.`;
}

export function arrived(): string {
  return "Sei arrivato.";
}

export function offRoute(): string {
  return "Fuori percorso. Ricalcolo.";
}

export function nextWalk(leg: Leg): string {
  const dest = nicePlace(leg.to.name);
  const mins = Math.max(1, Math.round(leg.duration / 60));
  if (isTransit(leg.mode)) return boardPhrase(leg);
  if (isWalk(leg.mode)) return `A piedi verso ${dest}, ${mins} minuti.`;
  return `Prosegui verso ${dest}.`;
}

export function nicePlace(name: string): string {
  const n = (name || "").trim();
  if (!n || n === "START") return "la partenza";
  if (n === "END") return "la destinazione";
  return n;
}

export function capitalize(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function itinerarySummary(legs: Leg[]): string {
  const bits: string[] = [];
  for (const leg of legs) {
    if (isWalk(leg.mode)) {
      bits.push(`${Math.max(1, Math.round(leg.duration / 60))} min a piedi`);
    } else if (leg.mode.toUpperCase() === "RENTAL" || leg.rental) {
      bits.push(vehicleWord(leg.mode, leg.rental?.systemName, leg.rental?.formFactor));
    } else if (isTransit(leg.mode) || leg.mode.toUpperCase() === "CAR") {
      bits.push(vehicleWord(leg.mode, leg.displayName || leg.routeShortName));
    }
  }
  return bits.join(" · ");
}
