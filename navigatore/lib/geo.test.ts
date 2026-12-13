import assert from "node:assert/strict";
import test from "node:test";
import { decodePolyline, haversine, remainingAhead, snapToPath } from "./geo";
import { alightSoon, turnPhrase, vehicleWord } from "./phrases";
import { cueFor } from "./guidance";
import type { Itinerary } from "./types";

test("polyline roundtrip-ish decode of a known short string", () => {
  // encode 41.9,12.5 then 41.91,12.51 at precision 5 using a hand-built path via decode of OSRM-like
  const pts = decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@", 5);
  assert.ok(pts.length >= 2);
  assert.ok(Number.isFinite(pts[0].lat));
});

test("haversine Colosseo-Termini ~1.4km", () => {
  const d = haversine({ lat: 41.8902, lon: 12.4922 }, { lat: 41.901, lon: 12.501 });
  assert.ok(d > 1000 && d < 2500);
});

test("remainingAhead drops passed stops", () => {
  const stops = [
    { name: "A", lat: 41.89, lon: 12.49 },
    { name: "B", lat: 41.895, lon: 12.493 },
    { name: "C", lat: 41.9, lon: 12.496 },
  ];
  const nearB = remainingAhead({ lat: 41.895, lon: 12.493 }, stops);
  assert.equal(nearB[0].name, "B");
  assert.ok(nearB.some((s) => s.name === "C"));
});

test("snapToPath is close to the line", () => {
  const path = [
    { lat: 0, lon: 0 },
    { lat: 0, lon: 0.01 },
  ];
  const snap = snapToPath({ lat: 0.0002, lon: 0.005 }, path);
  assert.ok(snap && snap.distance < 50);
});

test("Italian voice phrases", () => {
  assert.match(vehicleWord("BUS", "64"), /bus 64/);
  assert.equal(turnPhrase("RIGHT", "Via Nazionale"), "gira a destra in Via Nazionale");
  assert.match(alightSoon("Termini", 1), /scendi/i);
  assert.match(alightSoon("Termini", 3), /fermate/i);
});

test("guidance board then alight", () => {
  const it: Itinerary = {
    duration: 600,
    startTime: new Date().toISOString(),
    endTime: new Date(Date.now() + 600000).toISOString(),
    transfers: 0,
    legs: [
      {
        mode: "BUS",
        from: { name: "Casa", lat: 41.89, lon: 12.49 },
        to: { name: "Termini", lat: 41.9, lon: 12.5 },
        duration: 600,
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 600000).toISOString(),
        displayName: "64",
        headsign: "Termini",
        intermediateStops: [{ name: "Mezzo", lat: 41.895, lon: 12.495 }],
      },
    ],
  };
  const board = cueFor(it, { lat: 41.89, lon: 12.49, at: Date.now() }, 0);
  assert.equal(board.cue?.kind, "board");
  const ride = cueFor(it, { lat: 41.895, lon: 12.495, at: Date.now() }, 0);
  assert.ok(ride.cue?.kind === "ride" || ride.cue?.kind === "alight");
  const end = cueFor(it, { lat: 41.9, lon: 12.5, at: Date.now() }, 0);
  assert.equal(end.cue?.kind, "arrive");
});
