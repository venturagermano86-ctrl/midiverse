"use client";

import { cueFor, openingCue } from "@/lib/guidance";
import { formatEuro } from "@/lib/cost";
import { clock, formatDuration } from "@/lib/geo";
import { filterFix, type Fix } from "@/lib/gps";
import { itinerarySummary } from "@/lib/phrases";
import { preloadVoices, speak, startGuideHold, stopSpeech, unlockSpeech } from "@/lib/speech";
import type { GeocodeHit, Itinerary, LatLng, PlanResponse, TravelMode } from "@/lib/types";
import { geometryPoints } from "@/lib/geo";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapCanvas } from "./MapCanvas";

type Phase = "search" | "pick" | "nav";

const ROME: LatLng = { lat: 41.893, lon: 12.483 };

export function Navigator() {
  const [me, setMe] = useState<Fix | null>(null);
  const [gpsAcc, setGpsAcc] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<GeocodeHit[]>([]);
  const [dest, setDest] = useState<(GeocodeHit & LatLng) | null>(null);
  const [mode, setMode] = useState<TravelMode>("all");
  const [plan, setPlan] = useState<PlanResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<Itinerary | null>(null);
  const [phase, setPhase] = useState<Phase>("search");
  const [cueText, setCueText] = useState(
    "Cuffie se le hai, altrimenti altoparlante. Ti dico dove girare e quando scendere.",
  );
  const [follow, setFollow] = useState(true);
  const [simulate, setSimulate] = useState(false);
  const [gpsOn, setGpsOn] = useState(false);
  const spoken = useRef<Set<string>>(new Set());
  const skipGeocode = useRef(false);
  const legIndex = useRef(0);
  const watchId = useRef<number | null>(null);
  const simTimer = useRef<number | null>(null);
  const gpsTimer = useRef<number | null>(null);
  const simAlong = useRef(0);
  const lastFix = useRef<Fix | null>(null);

  const origin = me || ROME;

  useEffect(() => {
    preloadVoices();
  }, []);

  const applyCoords = useCallback((coords: GeolocationCoordinates) => {
    const next = filterFix(lastFix.current, coords);
    if (!next) return;
    lastFix.current = next;
    setMe(next);
    setGpsAcc(next.accuracy ?? null);
    setError("");
  }, []);

  const startGps = useCallback(() => {
    if (!navigator.geolocation) {
      setError("GPS non disponibile su questo dispositivo.");
      return;
    }
    setGpsOn(true);
    const opts: PositionOptions = { enableHighAccuracy: true, maximumAge: 800, timeout: 25000 };
    const onErr = () => {
      setError("GPS debole. Esci all’aperto e tieni Safari in primo piano.");
      window.setTimeout(() => {
        if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
        watchId.current = navigator.geolocation.watchPosition((p) => applyCoords(p.coords), onErr, opts);
      }, 1500);
    };
    navigator.geolocation.getCurrentPosition((p) => applyCoords(p.coords), onErr, opts);
    if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = navigator.geolocation.watchPosition((p) => applyCoords(p.coords), onErr, opts);
    if (gpsTimer.current) window.clearInterval(gpsTimer.current);
    gpsTimer.current = window.setInterval(() => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
      watchId.current = navigator.geolocation.watchPosition((p) => applyCoords(p.coords), onErr, opts);
    }, 40000);
  }, [applyCoords]);

  useEffect(() => {
    return () => {
      if (watchId.current != null) navigator.geolocation.clearWatch(watchId.current);
      if (simTimer.current) window.clearInterval(simTimer.current);
      if (gpsTimer.current) window.clearInterval(gpsTimer.current);
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (skipGeocode.current) {
      skipGeocode.current = false;
      return;
    }
    if (query.trim().length < 2) {
      setHits([]);
      return;
    }
    const t = window.setTimeout(async () => {
      const u = new URLSearchParams({ q: query, lat: String(origin.lat), lon: String(origin.lon) });
      const res = await fetch(`/api/geocode?${u}`);
      const data = (await res.json()) as { hits?: GeocodeHit[] };
      setHits(data.hits || []);
    }, 220);
    return () => window.clearTimeout(t);
  }, [query, origin.lat, origin.lon]);

  const requestPlan = useCallback(
    async (to: LatLng, travel: TravelMode, from = origin) => {
      setBusy(true);
      setError("");
      try {
        const u = new URLSearchParams({
          fromLat: String(from.lat),
          fromLon: String(from.lon),
          toLat: String(to.lat),
          toLon: String(to.lon),
          mode: travel,
        });
        const res = await fetch(`/api/plan?${u}`);
        const data = (await res.json()) as PlanResponse;
        if (data.error && !data.itineraries?.length) setError(data.error);
        setPlan(data);
        setPhase("pick");
      } catch {
        setError("Non riesco a calcolare il percorso.");
      } finally {
        setBusy(false);
      }
    },
    [origin],
  );

  const chooseDest = (hit: GeocodeHit) => {
    skipGeocode.current = true;
    setDest(hit);
    setQuery(hit.area ? `${hit.name}, ${hit.area}` : hit.name);
    setHits([]);
    void requestPlan(hit, mode);
  };

  const options = useMemo(() => {
    if (!plan) return [];
    const seen = new Set<string>();
    const list = [...(plan.itineraries || [])];
    if (plan.direct?.[0]) list.push(plan.direct[0]);
    return list.filter((it) => {
      const key = it.legs.map((l) => `${l.mode}-${l.routeShortName}-${l.from.name}-${l.to.name}`).join("|");
      if (seen.has(key)) return false;
      seen.add(key);
      return it.legs.length > 0;
    });
  }, [plan]);

  const announce = (id: string, text: string) => {
    if (spoken.current.has(id)) return;
    spoken.current.add(id);
    setCueText(text);
    speak(text);
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(40);
  };

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === "visible" && gpsOn) startGps();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [gpsOn, startGps]);

  const begin = (it: Itinerary) => {
    unlockSpeech();
    startGuideHold();
    startGps();
    setPicked(it);
    setPhase("nav");
    setFollow(true);
    spoken.current = new Set();
    legIndex.current = 0;
    const open = openingCue(it);
    announce(open.id, open.text);
  };

  useEffect(() => {
    if (phase !== "nav" || !picked || !me || simulate) return;
    const { cue, index } = cueFor(picked, { ...me, at: Date.now() }, legIndex.current);
    legIndex.current = index;
    if (cue) announce(cue.id, cue.text);
  }, [me, phase, picked, simulate]);

  const fullPath = useMemo(() => {
    if (!picked) return [];
    return picked.legs.flatMap((leg) => {
      const pts = geometryPoints(leg.legGeometry);
      return pts.length ? pts : [{ lat: leg.from.lat, lon: leg.from.lon }, { lat: leg.to.lat, lon: leg.to.lon }];
    });
  }, [picked]);

  const startSim = () => {
    if (!picked || fullPath.length < 2) return;
    unlockSpeech();
    setSimulate(true);
    setPhase("nav");
    spoken.current = new Set();
    legIndex.current = 0;
    simAlong.current = 0;
    const open = openingCue(picked);
    announce(open.id, open.text);
    if (simTimer.current) window.clearInterval(simTimer.current);
    simTimer.current = window.setInterval(() => {
      simAlong.current += 18;
      let walked = 0;
      let point = fullPath[0];
      for (let i = 0; i < fullPath.length - 1; i++) {
        const a = fullPath[i];
        const b = fullPath[i + 1];
        const d = Math.max(1, Math.hypot((b.lat - a.lat) * 111320, (b.lon - a.lon) * 111320 * Math.cos((a.lat * Math.PI) / 180)));
        if (walked + d >= simAlong.current) {
          const t = (simAlong.current - walked) / d;
          point = { lat: a.lat + (b.lat - a.lat) * t, lon: a.lon + (b.lon - a.lon) * t };
          break;
        }
        walked += d;
        point = b;
      }
      setMe({ ...point, heading: 0, at: Date.now() });
      const { cue, index } = cueFor(picked, { ...point, at: Date.now() }, legIndex.current);
      legIndex.current = index;
      if (cue) announce(cue.id, cue.text);
    }, 700);
  };

  const stopNav = () => {
    setPhase(picked ? "pick" : "search");
    setSimulate(false);
    if (simTimer.current) window.clearInterval(simTimer.current);
    stopSpeech();
  };

  const mapCenter = me || dest || ROME;

  return (
    <main className="relative h-dvh w-full text-mist">
      <MapCanvas
        center={mapCenter}
        me={me}
        dest={dest}
        itinerary={picked || options[0] || null}
        follow={follow && phase === "nav"}
        onTap={(p) => {
          if (phase === "nav") return;
          const hit = { name: "Punto sulla mappa", lat: p.lat, lon: p.lon };
          setDest(hit);
          setQuery(hit.name);
          void requestPlan(p, mode);
        }}
      />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-3 pt-[max(12px,env(safe-area-inset-top))]">
        <div className="pointer-events-auto sheet rounded-2xl border border-line p-3 shadow-2xl">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-walk">
            Cuffie automatiche · se no audio
          </p>
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPhase("search");
            }}
            placeholder="Dove vai?"
            className="w-full rounded-xl border border-line bg-black/30 px-3 py-3 text-base outline-none placeholder:text-mute"
            autoComplete="off"
            enterKeyHint="search"
          />
          <div className="mt-2 flex gap-2">
            {(
              [
                ["all", "Tutti"],
                ["mixed", "Sharing"],
                ["transit", "Mezzi"],
                ["walk", "Piedi"],
                ["drive", "Auto"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setMode(id);
                  if (dest) void requestPlan(dest, id);
                }}
                className={`rounded-full px-3 py-1.5 text-sm ${mode === id ? "bg-walk text-ink" : "bg-white/5 text-mute"}`}
              >
                {label}
              </button>
            ))}
          </div>
          {hits.length > 0 && phase === "search" && !busy && (
            <ul className="mt-2 max-h-48 overflow-auto rounded-xl bg-black/40">
              {hits.map((h) => (
                <li key={`${h.id}-${h.lat}`}>
                  <button
                    type="button"
                    className="block w-full px-3 py-2 text-left text-sm hover:bg-white/10"
                    onClick={() => chooseDest(h)}
                  >
                    <span className="font-medium">{h.name}</span>
                    {h.area ? <span className="text-mute"> · {h.area}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="absolute bottom-0 inset-x-0 z-10 p-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="sheet rounded-2xl border border-line p-4 shadow-2xl">
          {error ? <p className="mb-2 text-sm text-rose-300">{error}</p> : null}
          {busy ? <p className="mb-2 text-sm text-mute">Calcolo percorso…</p> : null}

          {phase !== "nav" && options.length > 0 && (
            <ul className="mb-3 max-h-52 space-y-2 overflow-auto">
              {options.map((it, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => begin(it)}
                    className="w-full rounded-xl border border-line bg-white/5 px-3 py-3 text-left"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-lg font-semibold">{formatEuro(it.price?.total ?? 0)}</span>
                      <span className="text-xs text-mute">
                        {formatDuration(it.duration)} · {clock(it.startTime)}
                        {it.badge === "cheap" || it.badge === "best" ? " · più conveniente" : ""}
                        {it.badge === "fast" ? " · più veloce" : ""}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-walk">{itinerarySummary(it.legs)}</p>
                    {it.price?.label ? <p className="mt-1 text-xs text-mute">{it.price.label}</p> : null}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {phase === "nav" && (
            <div className="mb-3">
              <p className="text-[11px] uppercase tracking-[0.16em] text-ride">In cuffia o dall’altoparlante</p>
              <p className="mt-1 text-xl font-semibold leading-snug" data-testid="cue">
                {cueText}
              </p>
              <p className="mt-2 text-xs text-mute">
                Lascia lo schermo acceso. Ti dico giri, treni/bus e quando scendere. I prezzi sharing sono stime.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                startGuideHold();
                setCueText("Devi sentire un beep e poi la voce. Alza il volume laterale e togli il silenzioso.");
              }}
              className="rounded-full bg-walk px-5 py-3 text-sm font-semibold text-ink"
            >
              Senti la voce
            </button>
            {!gpsOn && (
              <button type="button" onClick={startGps} className="rounded-full bg-white/10 px-4 py-2 text-sm">
                Attiva GPS
              </button>
            )}
            {gpsOn && gpsAcc != null && (
              <span className="rounded-full bg-white/10 px-3 py-2 text-xs text-mute">
                GPS {Math.round(gpsAcc)} m
              </span>
            )}
            {phase === "nav" ? (
              <>
                <button type="button" onClick={stopNav} className="rounded-full bg-white/10 px-4 py-2 text-sm">
                  Stop
                </button>
                <button
                  type="button"
                  onClick={() => setFollow((v) => !v)}
                  className="rounded-full bg-white/10 px-4 py-2 text-sm"
                >
                  {follow ? "Sblocca mappa" : "Ricentra"}
                </button>
              </>
            ) : options[0] ? (
              <>
                <button
                  type="button"
                  onClick={() => begin(options[0])}
                  className="rounded-full bg-walk px-5 py-3 text-sm font-semibold text-ink"
                >
                  Parti con voce
                </button>
                <button type="button" onClick={startSim} className="rounded-full bg-white/10 px-4 py-2 text-sm">
                  Simula
                </button>
              </>
            ) : (
              <p className="text-sm text-mute">
                Cerca un posto o tocca la mappa. Poi parti: se hai le cuffie ci va da solo, senno dall’altoparlante.
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
