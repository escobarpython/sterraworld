"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { LatLng } from "./LocationPicker";

type Result = { label: string; detail: string; lat: number; lng: number };

// Busca de endereço com o Photon (geocodificador gratuito do OpenStreetMap, sem chave).
// Também aceita coordenadas digitadas: "-23.56, -46.65".
export default function AddressSearch({ near, onPick }: { near: LatLng | null; onPick: (v: LatLng) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "empty" | "error">("idle");
  const [active, setActive] = useState(-1);
  const listId = useId();
  const inputId = useId();
  const nearRef = useRef(near);

  useEffect(() => {
    nearRef.current = near;
  }, [near]);

  useEffect(() => {
    const text = q.trim();
    const coords = parseCoords(text);
    if (coords || text.length < 3) {
      const t = setTimeout(() => {
        setResults(coords ? [{ label: "Usar estas coordenadas", detail: `${coords.lat}, ${coords.lng}`, ...coords }] : []);
        setStatus("idle");
      }, 0);
      return () => clearTimeout(t);
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setStatus("loading");
      try {
        const u = new URL("https://photon.komoot.io/api/");
        u.searchParams.set("q", text);
        u.searchParams.set("limit", "5");
        const n = nearRef.current;
        if (n) {
          u.searchParams.set("lat", String(n.lat));
          u.searchParams.set("lon", String(n.lng));
        }
        const res = await fetch(u, { signal: ctrl.signal });
        if (!res.ok) throw new Error();
        const data = (await res.json()) as {
          features: { properties: Record<string, string>; geometry: { coordinates: [number, number] } }[];
        };
        const list = data.features.map(toResult);
        setResults(list);
        setActive(-1);
        setStatus(list.length ? "idle" : "empty");
      } catch (e) {
        if ((e as Error).name !== "AbortError") setStatus("error");
      }
    }, 400); // espera a pessoa parar de digitar
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);

  const choose = (r: Result) => {
    onPick({ lat: r.lat, lng: r.lng });
    setQ(r.label === "Usar estas coordenadas" ? r.detail : r.label);
    setResults([]);
  };

  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a <= 0 ? results.length - 1 : a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault(); // não envia o formulário
      choose(results[Math.max(0, active)]);
    } else if (e.key === "Escape") {
      setResults([]);
    }
  };

  const open = results.length > 0;

  return (
    <div className="relative">
      <label htmlFor={inputId} className="sr-only">Buscar endereço</label>
      <input
        id={inputId}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={onKey}
        placeholder="Digite um endereço, lugar ou cidade"
        className="field"
      />
      <p className="hint mt-1" aria-live="polite">
        {status === "loading" && "Procurando…"}
        {status === "empty" && "Nada encontrado. Tente outro jeito ou toque no mapa."}
        {status === "error" && "A busca falhou. Toque no mapa para marcar."}
      </p>
      {open && (
        <ul id={listId} role="listbox" className="results">
          {results.map((r, i) => (
            <li
              key={`${r.lat},${r.lng},${i}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(r)}
            >
              <strong>{r.label}</strong>
              {r.detail && <span>{r.detail}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function toResult(f: { properties: Record<string, string>; geometry: { coordinates: [number, number] } }): Result {
  const p = f.properties;
  const street = p.street ? [p.street, p.housenumber].filter(Boolean).join(", ") : "";
  const label = p.name || street || p.district || p.city || p.state || p.country || "Lugar";
  const detail = [p.name ? street : "", p.district, p.city, p.state, p.country]
    .filter((x, i, a) => x && x !== label && a.indexOf(x) === i)
    .join(" · ");
  const [lng, lat] = f.geometry.coordinates;
  return { label, detail, lat, lng };
}

function parseCoords(s: string): LatLng | null {
  const m = s.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
