"use client";
import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { AttributionControl, MapContainer, Marker, Polyline, TileLayer, useMap } from "react-leaflet";
import type { Facility, Lang, Village } from "@/lib/types";

const icon = (cls: string, html = "") =>
  L.divIcon({ className: "", html: `<div class="${cls}">${html}</div>`, iconSize: [32, 32], iconAnchor: [16, 16] });

function FitTo({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join("|");
  const latest = useRef(points);
  latest.current = points;
  useEffect(() => {
    if (!points.length) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const b = L.latLngBounds(points);
    if (reduce) map.fitBounds(b, { padding: [48, 48] });
    else map.flyToBounds(b, { padding: [48, 48], duration: 0.9 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map]);
  // Колонка меняет ширину анимированно (десктоп, вкладка «Рядом») — пересчитываем размер и рамку.
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
      clearTimeout(t);
      t = setTimeout(() => map.fitBounds(L.latLngBounds(latest.current), { padding: [48, 48] }), 120);
    });
    ro.observe(map.getContainer());
    return () => {
      clearTimeout(t);
      ro.disconnect();
    };
  }, [map]);
  return null;
}

export default function MapView({
  lang,
  village,
  facilities,
  routeIds,
  selectedId,
  onSelect,
}: {
  lang: Lang;
  village: Village;
  facilities: Facility[];
  routeIds: string[];
  selectedId?: string | null;
  onSelect: (id: string) => void;
}) {
  const routeFacilities = routeIds.map((id) => facilities.find((f) => f.id === id)).filter(Boolean) as Facility[];
  const line: [number, number][] = [[village.lat, village.lng], ...routeFacilities.map((f) => [f.lat, f.lng] as [number, number])];
  const fit = line.length > 1 ? line : [[village.lat, village.lng] as [number, number]];
  const homeIcon = useMemo(() => icon("pin--home"), []);

  return (
    <MapContainer
      center={[village.lat, village.lng]}
      zoom={10}
      scrollWheelZoom={false}
      zoomControl
      attributionControl={false}
      style={{ width: "100%", height: "100%" }}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <AttributionControl prefix="Leaflet" />
      <FitTo points={fit} />
      <Polyline
        key={line.map((p) => p.join(",")).join("|")}
        positions={line}
        pathOptions={{ color: "#7d222a", weight: 3, opacity: 0.9, className: "route-path", dashArray: undefined }}
      />
      <Marker position={[village.lat, village.lng]} icon={homeIcon} title={village.name[lang]} />
      {facilities.map((f) => {
        const idx = routeIds.indexOf(f.id);
        const ic =
          idx >= 0
            ? icon("pin", String(idx + 1))
            : icon("pin--minor", "");
        return (
          <Marker
            key={`${f.id}-${idx}-${selectedId === f.id}`}
            position={[f.lat, f.lng]}
            icon={ic}
            title={f.name[lang]}
            zIndexOffset={idx >= 0 ? 1000 : selectedId === f.id ? 500 : 0}
            eventHandlers={{ click: () => onSelect(f.id) }}
          />
        );
      })}
    </MapContainer>
  );
}
