import type { Pin } from "./types";

// Inclinação estável por adesivo (-6° a 6°), para parecer colado à mão.
export function tiltFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((Math.abs(h) % 120) - 60) / 10;
}

function face(pin: Pin) {
  const f = document.createElement("span");
  f.className = pin.is_cutout ? "sticker-face is-cutout" : "sticker-face";
  f.style.setProperty("--tilt", `${tiltFor(pin.id)}deg`);
  if (pin.is_cutout) f.style.setProperty("--mask", `url("${encodeURI(pin.photo_url)}")`);
  const img = document.createElement("img");
  img.src = pin.photo_url;
  img.alt = "";
  img.loading = "lazy";
  img.decoding = "async";
  img.draggable = false;
  const foil = document.createElement("span");
  foil.className = "foil";
  foil.setAttribute("aria-hidden", "true");
  f.append(img, foil);
  return f;
}

export function createSticker(pin: Pin, animate: boolean) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = animate ? "sticker stick-in" : "sticker";
  el.setAttribute("aria-label", pin.caption ? `Adesivo: ${pin.caption}` : "Adesivo");
  el.append(face(pin));
  return el;
}

export function createStack(top: Pin, count: number) {
  const el = document.createElement("button");
  el.type = "button";
  el.className = "sticker stack";
  el.setAttribute("aria-label", `${count} adesivos aqui. Aproximar`);
  el.append(face(top));
  const badge = document.createElement("span");
  badge.className = "stack-count";
  badge.textContent = String(count);
  el.append(badge);
  return el;
}

export function setLive(el: HTMLElement, live: boolean) {
  el.classList.toggle("is-live", live);
}
