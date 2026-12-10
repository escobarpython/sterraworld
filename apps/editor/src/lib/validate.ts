// Validações puras (sem I/O), reaproveitáveis e fáceis de testar.

export const MAX_BYTES = 2 * 1024 * 1024;
export const MAX_CAPTION = 140;

export type ImageKind = "jpeg" | "png" | "webp";

// Confere os magic bytes; não confia no Content-Type nem na extensão.
export function sniffImage(b: Uint8Array): ImageKind | null {
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (
    b.length >= 8 &&
    b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
    b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a
  ) return "png";
  if (
    b.length >= 12 &&
    b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && // RIFF
    b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50 // WEBP
  ) return "webp";
  return null;
}

export function parseCoord(v: FormDataEntryValue | null, min: number, max: number): number | null {
  if (typeof v !== "string" || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

// Remove caracteres de controle e invisíveis, junta espaços, corta nas pontas.
// Retorna null para legenda vazia e "too-long" se passar de 140 caracteres.
export function cleanCaption(v: FormDataEntryValue | null): string | null | "too-long" {
  if (typeof v !== "string") return null;
  const s = v
    .normalize("NFC")
    .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁤﻿]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return null;
  if ([...s].length > MAX_CAPTION) return "too-long";
  return s;
}
