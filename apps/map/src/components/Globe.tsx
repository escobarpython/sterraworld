"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Supercluster from "supercluster";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Map as MLMap, Marker as MLMarker } from "maplibre-gl";
import type { Pin } from "@/lib/types";
import { sterraStyle } from "@/lib/map-style";
import { createSticker, createStack, setLive } from "@/lib/sticker-dom";
import { useFoil } from "@/lib/use-foil";
import PinCard from "./PinCard";

const MAX_MARKERS = 40; // teto de adesivos desenhados ao mesmo tempo
const LIVE_RADIUS = 0.3; // fração da menor dimensão da tela: foil "vivo" perto do centro

type Entry = { marker: MLMarker; el: HTMLElement };

export default function Globe({ pins }: { pins: Pin[] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [selected, setSelected] = useState<{ pin: Pin; el: HTMLElement } | null>(null);
  const { needsPermission, requestPermission } = useFoil(wrapRef);

  // Pin → cartão com View Transition. O nome fica só no elemento clicado
  // durante a captura e é removido no callback, para nunca haver duplicata.
  const open = useCallback((pin: Pin, el: HTMLElement) => {
    const face = el.querySelector<HTMLElement>(".sticker-face")!;
    if (!document.startViewTransition) {
      setSelected({ pin, el });
      return;
    }
    face.style.viewTransitionName = "sticker";
    document.startViewTransition(() => {
      face.style.viewTransitionName = "";
      flushSync(() => setSelected({ pin, el }));
    });
  }, []);

  const close = useCallback(() => {
    if (!selected) return;
    const face = selected.el.querySelector<HTMLElement>(".sticker-face");
    if (!document.startViewTransition || !face || !face.isConnected) {
      setSelected(null);
      return;
    }
    const t = document.startViewTransition(() => {
      flushSync(() => setSelected(null));
      face.style.viewTransitionName = "sticker";
    });
    t.finished.finally(() => {
      face.style.viewTransitionName = "";
      selected.el.focus();
    });
  }, [selected]);

  useEffect(() => {
    let disposed = false;
    let map: MLMap | undefined;
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;

    const index = new Supercluster<{ pin: Pin }>({ radius: 80, maxZoom: 14 });
    index.load(
      pins.map((pin) => ({
        type: "Feature",
        properties: { pin },
        geometry: { type: "Point", coordinates: [pin.lng, pin.lat] },
      })),
    );

    const shown = new Map<string, Entry>();
    const seen = new Set<string>(); // anima "descolar e grudar" só uma vez por adesivo

    import("maplibre-gl").then(({ Map: MapGL, Marker, setWorkerUrl }) => {
      if (disposed || !mapRef.current) return;
      setWorkerUrl("/maplibre-gl-worker.mjs");
      const m = new MapGL({
        container: mapRef.current,
        style: sterraStyle(dark),
        center: [-30, 10],
        zoom: window.innerWidth < 600 ? 1.4 : 1.8,
        attributionControl: { compact: true },
        renderWorldCopies: false,
      });
      map = m;

      const update = () => {
        const z = Math.floor(m.getZoom());
        const c = m.getContainer();
        const w = c.clientWidth;
        const h = c.clientHeight;
        const cx = w / 2;
        const cy = h / 2;
        const center = m.getCenter();

        // No globo, getBounds() é pouco confiável; pegamos tudo e filtramos
        // pelo lado visível + distância ao centro da tela.
        const features = index
          .getClusters([-180, -85, 180, 85], z)
          .map((f) => {
            const [lng, lat] = f.geometry.coordinates as [number, number];
            const p = m.project([lng, lat]);
            return { f, lng, lat, d: Math.hypot(p.x - cx, p.y - cy), p };
          })
          .filter(({ lng, lat, p }) => {
            if (p.x < -60 || p.y < -60 || p.x > w + 60 || p.y > h + 60) return false;
            // descarta o lado de trás do globo (distância angular > 90°)
            return angularDistance(center.lng, center.lat, lng, lat) < 78;
          })
          .sort((a, b) => a.d - b.d)
          .slice(0, MAX_MARKERS);

        const next = new Set<string>();
        const liveR = Math.min(w, h) * LIVE_RADIUS;

        for (const { f, lng, lat, d } of features) {
          const props = f.properties as { cluster?: boolean; cluster_id?: number; point_count?: number; pin?: Pin };
          const key = props.cluster ? `c${props.cluster_id}@${z}` : `p${props.pin!.id}`;
          next.add(key);
          let entry = shown.get(key);
          if (!entry) {
            let el: HTMLElement;
            if (props.cluster) {
              const top = index.getLeaves(props.cluster_id!, 1)[0].properties.pin;
              el = createStack(top, props.point_count!);
              el.addEventListener("click", () => {
                const zoom = index.getClusterExpansionZoom(props.cluster_id!);
                m.easeTo({ center: [lng, lat], zoom: Math.max(zoom, m.getZoom() + 1) });
              });
            } else {
              const pin = props.pin!;
              el = createSticker(pin, !seen.has(key));
              el.addEventListener("click", () => open(pin, el));
            }
            seen.add(key);
            const marker = new Marker({ element: el, opacityWhenCovered: "0" }).setLngLat([lng, lat]).addTo(m);
            entry = { marker, el };
            shown.set(key, entry);
          }
          setLive(entry.el, d < liveR);
        }

        for (const [key, entry] of shown) {
          if (!next.has(key)) {
            entry.marker.remove();
            shown.delete(key);
          }
        }
      };

      m.on("load", update);
      m.on("moveend", update);
    });

    return () => {
      disposed = true;
      map?.remove();
    };
  }, [pins, open]);

  return (
    <div ref={wrapRef} className="foil-scope absolute inset-0">
      <div ref={mapRef} className="h-full w-full" />
      {needsPermission && (
        <button
          type="button"
          onClick={requestPermission}
          className="absolute right-4 top-3 min-h-11 rounded-full bg-bg/80 px-4 text-sm text-fg shadow backdrop-blur"
        >
          ✨ Ativar brilho
        </button>
      )}
      {selected && <PinCard pin={selected.pin} onClose={close} />}
    </div>
  );
}

function angularDistance(lng1: number, lat1: number, lng2: number, lat2: number) {
  const r = Math.PI / 180;
  const cos =
    Math.sin(lat1 * r) * Math.sin(lat2 * r) +
    Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.cos((lng2 - lng1) * r);
  return Math.acos(Math.min(1, Math.max(-1, cos))) / r;
}
