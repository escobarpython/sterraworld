"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import dynamic from "next/dynamic";
import { preparePhoto, type Prepared } from "@/lib/photo";
import type { LatLng } from "./LocationPicker";
import AddressSearch from "./AddressSearch";

const LocationPicker = dynamic(() => import("./LocationPicker"), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse border-2 border-fg bg-fg/5" />,
});

type Phase = "edit" | "sending" | "done";
type LocSource = "gps" | "foto" | "mapa" | null;

const MAX_CAPTION = 140;

// Troca de estado com View Transition quando houver suporte; sem suporte, corte seco.
function transition(update: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    update();
    return;
  }
  document.startViewTransition(() => flushSync(update));
}

export default function Editor({ mapUrl, turnstileSiteKey }: { mapUrl: string; turnstileSiteKey?: string }) {
  const [phase, setPhase] = useState<Phase>("edit");
  const [photo, setPhoto] = useState<Prepared | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [loc, setLoc] = useState<LatLng | null>(null);
  const [locSource, setLocSource] = useState<LocSource>(null);
  const [locating, setLocating] = useState(false);
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [testMode, setTestMode] = useState(false);
  const [approved, setApproved] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);
  const captionId = useId();

  // Libera a prévia antiga.
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setPreparing(true);
    try {
      const p = await preparePhoto(file);
      transition(() => {
        setPhoto(p);
        if (p.gps && !loc) {
          setLoc(p.gps);
          setLocSource("foto");
        }
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não conseguimos abrir essa foto.");
    } finally {
      setPreparing(false);
      e.target.value = "";
    }
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setError("Seu navegador não informa a localização. Toque no mapa para marcar.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setLoc({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocSource("gps");
      },
      () => {
        setLocating(false);
        setError("Não deu para pegar sua localização. Toque no mapa para marcar.");
      },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  };

  const onPick = useCallback((v: LatLng) => {
    setLoc(v);
    setLocSource("mapa");
  }, []);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!photo) return setError("Escolha uma foto.");
    if (!loc) return setError("Marque o local do adesivo no mapa.");
    setError(null);
    setPhase("sending");

    const fd = new FormData(e.currentTarget);
    fd.set("photo", photo.blob, photo.blob.type === "image/webp" ? "foto.webp" : "foto.jpg");
    fd.set("lat", String(loc.lat));
    fd.set("lng", String(loc.lng));
    fd.set("caption", caption);
    fd.set("is_cutout", "false");

    try {
      const res = await fetch("/api/pins", { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; test?: boolean; approved?: boolean };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Não deu para salvar agora. Tente de novo.");
      transition(() => {
        setTestMode(Boolean(data.test));
        setApproved(Boolean(data.approved));
        setPhase("done");
        window.scrollTo(0, 0);
      });
    } catch (err) {
      setPhase("edit");
      setError(err instanceof Error && err.message !== "Failed to fetch" ? err.message : "Sem conexão. Tente de novo.");
    }
  };

  const reset = () =>
    transition(() => {
      setPhase("edit");
      setPhoto(null);
      setLoc(null);
      setLocSource(null);
      setCaption("");
      setError(null);
    });

  if (phase === "done") {
    return (
      <section className="space-y-6" aria-live="polite">
        {photo && <Preview photo={photo} compact />}
        <h2 className="text-2xl font-bold">
          {approved
            ? "Seu adesivo está no mapa! Pode levar um minutinho para aparecer."
            : "Seu pin foi enviado e aparece no mapa depois da aprovação."}
        </h2>
        {testMode && (
          <p className="border-2 border-dashed border-fg p-3 text-sm">
            Modo de teste: nada foi gravado (Supabase não configurado).
          </p>
        )}
        <div className="flex flex-col gap-3">
          <a href={mapUrl} className="btn btn-primary">Ver o mapa</a>
          <button type="button" onClick={reset} className="btn">Colar outro</button>
        </div>
      </section>
    );
  }

  const sending = phase === "sending";

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-8" noValidate>
      {/* 1. Foto */}
      <fieldset className="space-y-3">
        <legend className="step">1. Foto do adesivo</legend>
        {photo ? <Preview photo={photo} /> : null}
        {/* Duas entradas: com capture abre direto a câmera; sem, abre a galeria/arquivos. */}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onFile}
          className="sr-only"
          id="photo-camera"
          disabled={sending || preparing}
        />
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/*"
          onChange={onFile}
          className="sr-only"
          id="photo-input"
          disabled={sending || preparing}
        />
        {preparing ? (
          <p className="btn" aria-live="polite">Preparando foto…</p>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <label htmlFor="photo-camera" className={`btn ${photo ? "" : "btn-primary"}`}>
              📷 Tirar foto
            </label>
            <label htmlFor="photo-input" className="btn">
              🖼️ Da galeria
            </label>
          </div>
        )}
        <p className="hint">A localização escondida na foto é apagada antes do envio.</p>
      </fieldset>

      {/* 2. Local */}
      {photo && (
        <fieldset className="space-y-3">
          <legend className="step">2. Onde ele está</legend>
          <AddressSearch near={loc} onPick={onPick} />
          <button type="button" onClick={useMyLocation} className="btn w-full" disabled={locating || sending}>
            {locating ? "Procurando…" : "📍 Usar minha localização"}
          </button>
          <LocationPicker value={loc} onChange={onPick} />
          <p className="hint" aria-live="polite">
            {loc
              ? `${sourceLabel(locSource)}: ${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}. Arraste o pin para ajustar.`
              : "Busque o endereço, use sua localização ou toque no mapa."}
          </p>
        </fieldset>
      )}

      {/* 3. Legenda */}
      {photo && (
        <fieldset className="space-y-2">
          <legend className="step">3. Legenda (opcional)</legend>
          <label htmlFor={captionId} className="sr-only">Legenda</label>
          <textarea
            id={captionId}
            name="caption_visible"
            value={caption}
            onChange={(e) => setCaption(e.target.value.slice(0, MAX_CAPTION))}
            maxLength={MAX_CAPTION}
            rows={2}
            className="field"
            placeholder="ex.: no poste em frente à padaria"
            disabled={sending}
          />
          <p className="hint text-right tabular-nums">{caption.length}/{MAX_CAPTION}</p>
        </fieldset>
      )}

      {/* Honeypot: invisível para pessoas, tentador para robôs. */}
      <div aria-hidden="true" className="hp">
        <label>
          Site
          <input type="text" name="website" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>

      {turnstileSiteKey && photo && (
        <>
          <script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />
          <div className="cf-turnstile" data-sitekey={turnstileSiteKey} data-language="pt-br" />
        </>
      )}

      {error && (
        <p ref={errorRef} tabIndex={-1} role="alert" className="border-2 border-[#ff7a9a] bg-[#ff7a9a]/10 p-3 text-sm font-bold text-[#ffa3b8]">
          {error}
        </p>
      )}

      {photo && (
        <button type="submit" className="btn btn-primary w-full" disabled={sending || !loc}>
          {sending ? "Salvando…" : "Salvar meu adesivo"}
        </button>
      )}
    </form>
  );
}

function Preview({ photo, compact = false }: { photo: Prepared; compact?: boolean }) {
  const ratio = photo.width / photo.height;
  // Compacto: cabe em 30% da altura da tela, para o botão ficar visível.
  const width = compact ? `min(100%, calc(30dvh * ${ratio.toFixed(4)}))` : undefined;
  return (
    <div className="preview" style={{ aspectRatio: `${photo.width} / ${photo.height}`, width }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={photo.url} alt="Prévia da sua foto" />
    </div>
  );
}

function sourceLabel(s: LocSource) {
  return s === "foto" ? "Local lido da foto" : s === "gps" ? "Sua localização" : "Ponto marcado";
}
