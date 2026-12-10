"use client";

import { useEffect, useRef } from "react";
import type { Pin } from "@/lib/types";

const fmt = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric" });

export default function PinCard({ pin, onClose }: { pin: Pin; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="card-backdrop absolute inset-0 z-10 flex items-end justify-center p-4 sm:items-center"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={pin.caption ?? "Adesivo"}
        className="card w-full max-w-sm rounded-2xl border border-accent/40 bg-surface p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className={`card-photo ${pin.is_cutout ? "is-cutout" : ""}`} style={{ viewTransitionName: "sticker" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={pin.photo_url} alt={pin.caption ?? "Foto do adesivo"} />
        </div>
        <div className="mt-4 space-y-1">
          {pin.caption && <p className="text-base leading-snug">{pin.caption}</p>}
          <p className="text-sm text-muted">
            <time dateTime={pin.created_at}>{fmt.format(new Date(pin.created_at))}</time>
          </p>
        </div>
        <div className="mt-4 flex gap-2">
          <a
            href={pin.photo_url}
            target="_blank"
            rel="noopener"
            className="flex min-h-11 flex-1 items-center justify-center rounded-xl bg-fg/10 px-4 text-sm font-medium"
          >
            Abrir foto
          </a>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="min-h-11 flex-1 rounded-xl bg-[image:var(--grad)] px-4 text-sm font-bold text-[#1a0b33]"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
