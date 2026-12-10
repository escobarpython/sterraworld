"use client";

import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MLMap, Marker as MLMarker } from "maplibre-gl";

export type LatLng = { lat: number; lng: number };

// Mapa plano com ruas (melhor para mirar um poste do que o globo).
// Tocar marca; o pin é arrastável; a câmera segue o ponto escolhido.
export default function LocationPicker({ value, onChange }: { value: LatLng | null; onChange: (v: LatLng) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const markerRef = useRef<MLMarker | null>(null);
  const onChangeRef = useRef(onChange);
  const valueRef = useRef(value);

  useEffect(() => {
    onChangeRef.current = onChange;
    valueRef.current = value;
  }, [onChange, value]);

  useEffect(() => {
    let disposed = false;
    import("maplibre-gl").then(({ Map, Marker, setWorkerUrl }) => {
      if (disposed || !ref.current) return;
      setWorkerUrl("/maplibre-gl-worker.mjs");
      const start = valueRef.current; // valor mais recente quando o mapa termina de carregar
      const map = new Map({
        container: ref.current,
        style: "https://tiles.openfreemap.org/styles/liberty",
        center: start ? [start.lng, start.lat] : [-30, 10],
        zoom: start ? 16 : 1,
        attributionControl: { compact: true },
      });
      mapRef.current = map;
      const marker = new Marker({ draggable: true, color: "#d63a0c" });
      markerRef.current = marker;
      if (start) marker.setLngLat([start.lng, start.lat]).addTo(map);
      marker.on("dragend", () => {
        const p = marker.getLngLat();
        onChangeRef.current({ lat: p.lat, lng: p.lng });
      });
      map.on("click", (e) => onChangeRef.current({ lat: e.lngLat.lat, lng: wrapLng(e.lngLat.lng) }));
    });
    return () => {
      disposed = true;
      mapRef.current?.remove();
    };
  }, []);

  // Reflete mudanças vindas de fora (GPS, EXIF, toque) no pin e na câmera.
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || !value) return;
    marker.setLngLat([value.lng, value.lat]).addTo(map);
    const z = Math.max(map.getZoom(), 15);
    map.easeTo({ center: [value.lng, value.lat], zoom: z, duration: 600 });
  }, [value]);

  return (
    <div className="relative h-72 overflow-hidden rounded-none border-2 border-fg">
      <div ref={ref} className="h-full w-full" />
    </div>
  );
}

function wrapLng(lng: number) {
  return ((((lng + 180) % 360) + 360) % 360) - 180;
}
