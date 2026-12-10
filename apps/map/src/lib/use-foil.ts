"use client";

import { type RefObject, useCallback, useEffect, useState, useSyncExternalStore } from "react";

type IOSOrientation = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

// Ponteiro e giroscópio escrevem UMA variável por eixo (--fx, --fy, de -1 a 1)
// no <html>, uma vez por quadro. Todos os adesivos leem dela via CSS.
// Com prefers-reduced-motion nada é escutado e o foil fica estático.
export function useFoil(ref: RefObject<HTMLElement | null>) {
  const [gyroOn, setGyroOn] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  // iOS exige pedir permissão do giroscópio num gesto do usuário.
  const isIOSGate = useSyncExternalStore(noopSubscribe, iosNeedsPermission, () => false);
  const needsPermission = isIOSGate && !gyroOn && !dismissed;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let fx = 0, fy = 0, raf = 0;
    // Escreve no <html> para o título também ler as mesmas variáveis.
    const root = document.documentElement;
    const flush = () => {
      raf = 0;
      root.style.setProperty("--fx", fx.toFixed(3));
      root.style.setProperty("--fy", fy.toFixed(3));
    };
    const set = (x: number, y: number) => {
      fx = Math.max(-1, Math.min(1, x));
      fy = Math.max(-1, Math.min(1, y));
      if (!raf) raf = requestAnimationFrame(flush);
    };

    // Ponteiro (mouse e arraste no toque)
    const onPointer = (e: PointerEvent) => {
      set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    // Inclinação do aparelho
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      set(e.gamma / 30, (e.beta - 45) / 30);
    };
    const DOE = window.DeviceOrientationEvent as IOSOrientation | undefined;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    if (DOE && coarse) {
      if (typeof DOE.requestPermission !== "function" || gyroOn) {
        window.addEventListener("deviceorientation", onTilt);
      }
    }

    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onTilt);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [ref, gyroOn]);

  const requestPermission = useCallback(async () => {
    const DOE = window.DeviceOrientationEvent as IOSOrientation;
    try {
      const res = await DOE.requestPermission?.();
      if (res === "granted") setGyroOn(true);
      else setDismissed(true);
    } catch {
      setDismissed(true);
    }
  }, []);

  return { needsPermission, requestPermission };
}

const noopSubscribe = () => () => {};
function iosNeedsPermission() {
  const DOE = window.DeviceOrientationEvent as IOSOrientation | undefined;
  return (
    typeof DOE?.requestPermission === "function" &&
    window.matchMedia("(pointer: coarse)").matches &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
