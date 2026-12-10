"use client";

import { useEffect, useRef } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Pin } from "@/lib/types";
import { sterraStyle } from "@/lib/map-style";

export default function Globe({ pins }: { pins: Pin[] }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let disposed = false;
    let map: import("maplibre-gl").Map | undefined;
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    import("maplibre-gl").then(({ Map, Marker, setWorkerUrl }) => {
      setWorkerUrl("/maplibre-gl-worker.mjs");
      if (disposed || !ref.current) return;
      map = new Map({
        container: ref.current,
        style: sterraStyle(dark),
        center: [-30, 15],
        zoom: 1.4,
        attributionControl: { compact: true },
        renderWorldCopies: false,
      });
      // Pins comuns (etapa 2). Na etapa 3 viram adesivos com foil e cluster.
      for (const p of pins) {
        const el = document.createElement("button");
        el.type = "button";
        el.className = "pin";
        el.setAttribute("aria-label", p.caption ?? "Adesivo");
        el.innerHTML = `<img src="${p.photo_url}" alt="" loading="lazy" />`;
        new Marker({ element: el, opacityWhenCovered: "0" }).setLngLat([p.lng, p.lat]).addTo(map);
      }
    });

    return () => {
      disposed = true;
      map?.remove();
    };
  }, [pins]);

  return (
    <div className="absolute inset-0">
      <div ref={ref} className="h-full w-full" />
    </div>
  );
}
