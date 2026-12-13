"use client";

import { geometryPoints } from "@/lib/geo";
import type { Itinerary, LatLng } from "@/lib/types";
import { isRental, isTransit, isWalk, rentalKind } from "@/lib/types";
import { useEffect, useRef } from "react";

type Props = {
  center: LatLng;
  me: (LatLng & { heading?: number | null }) | null;
  dest: LatLng | null;
  itinerary: Itinerary | null;
  follow: boolean;
  onTap: (p: LatLng) => void;
};

export function MapCanvas({ center, me, dest, itinerary, follow, onTap }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const layers = useRef<import("leaflet").LayerGroup | null>(null);
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;

  useEffect(() => {
    let cancelled = false;
    let onResize: (() => void) | undefined;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !el.current || mapRef.current) return;
      const map = L.map(el.current, {
        zoomControl: false,
        attributionControl: true,
      }).setView([center.lat, center.lon], 15);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);
      L.control.zoom({ position: "topright" }).addTo(map);
      layers.current = L.layerGroup().addTo(map);
      map.on("click", (e: { latlng: { lat: number; lng: number } }) => {
        onTapRef.current({ lat: e.latlng.lat, lon: e.latlng.lng });
      });
      mapRef.current = map;
      onResize = () => map.invalidateSize();
      window.addEventListener("resize", onResize);
      window.setTimeout(onResize, 200);
    })();
    return () => {
      cancelled = true;
      if (onResize) window.removeEventListener("resize", onResize);
    };
  }, [center.lat, center.lon]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !follow) return;
    map.panTo([center.lat, center.lon], { animate: true });
  }, [center.lat, center.lon, follow]);

  useEffect(() => {
    let alive = true;
    (async () => {
      const L = await import("leaflet");
      const map = mapRef.current;
      const group = layers.current;
      if (!alive || !map || !group) return;
      group.clearLayers();

      if (itinerary) {
        itinerary.legs.forEach((leg) => {
          const pts = geometryPoints(leg.legGeometry).map((p) => [p.lat, p.lon] as [number, number]);
          if (pts.length < 2) {
            pts.push([leg.from.lat, leg.from.lon], [leg.to.lat, leg.to.lon]);
          }
          const color = isWalk(leg.mode)
            ? "#5eead4"
            : isRental(leg)
              ? rentalKind(leg) === "car"
                ? "#38bdf8"
                : rentalKind(leg) === "scooter" || rentalKind(leg) === "moped"
                  ? "#c084fc"
                  : "#a3e635"
              : isTransit(leg.mode)
                ? `#${(leg.routeColor || "fbbf24").replace("#", "")}`
                : "#93c5fd";
          L.polyline(pts, {
            color,
            weight: isWalk(leg.mode) ? 5 : 7,
            opacity: 0.92,
            dashArray: isWalk(leg.mode) ? "8 10" : undefined,
          }).addTo(group);
          if (isTransit(leg.mode)) {
            [leg.from, ...(leg.intermediateStops || []), leg.to].forEach((s, i, arr) => {
              const last = i === arr.length - 1;
              L.circleMarker([s.lat, s.lon], {
                radius: last ? 8 : 5,
                color: last ? "#fb7185" : "#fbbf24",
                fillColor: last ? "#fb7185" : "#0b1a22",
                fillOpacity: 1,
                weight: 2,
              })
                .bindTooltip(last ? `Scendi: ${s.name}` : s.name)
                .addTo(group);
            });
          }
        });
      }

      if (dest) {
        L.circleMarker([dest.lat, dest.lon], {
          radius: 10,
          color: "#fb7185",
          fillColor: "#fb7185",
          fillOpacity: 0.9,
          weight: 2,
        }).addTo(group);
      }

      if (me) {
        const heading = me.heading ?? 0;
        const icon = L.divIcon({
          className: "",
          html: `<div style="width:28px;height:28px;transform:rotate(${heading}deg);display:flex;align-items:center;justify-content:center">
            <div style="width:0;height:0;border-left:8px solid transparent;border-right:8px solid transparent;border-bottom:22px solid #5eead4;filter:drop-shadow(0 0 6px #5eead4)"></div>
          </div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        L.marker([me.lat, me.lon], { icon, zIndexOffset: 900 }).addTo(group);
        L.circle([me.lat, me.lon], { radius: 18, color: "#5eead4", fillOpacity: 0.08, weight: 1 }).addTo(group);
      }
    })();
    return () => {
      alive = false;
    };
  }, [me, dest, itinerary]);

  return <div ref={el} className="absolute inset-0 z-0" data-testid="map" />;
}
