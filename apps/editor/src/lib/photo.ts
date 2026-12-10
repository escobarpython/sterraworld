// Preparo da foto no navegador: lê o GPS do EXIF, reduz para 1600 px no lado
// maior e re-codifica na canvas (o que descarta TODO o EXIF, inclusive o GPS).

export type Prepared = {
  blob: Blob;
  url: string; // object URL para a prévia
  width: number;
  height: number;
  gps: { lat: number; lng: number } | null;
};

const MAX_SIDE = 1600;
const MAX_BYTES = 1.9 * 1024 * 1024;

export async function preparePhoto(file: File): Promise<Prepared> {
  // 1) GPS antes de remover. "mini" do exifr basta para JPEG/HEIC com GPS.
  let gps: Prepared["gps"] = null;
  try {
    const { gps: readGps } = await import("exifr/dist/mini.esm.mjs");
    const g = await readGps(file);
    if (g && Number.isFinite(g.latitude) && Number.isFinite(g.longitude)) {
      gps = { lat: g.latitude, lng: g.longitude };
    }
  } catch {
    // sem EXIF: tudo bem
  }

  // 2) Decodifica respeitando a orientação da câmera.
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Não conseguimos abrir essa foto. Tente outra (JPEG, PNG ou WebP).");
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const width = Math.round(bmp.width * scale);
  const height = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, width, height);
  bmp.close();

  // 3) WebP quando o navegador sabe gerar (o Safari devolve PNG; aí usamos JPEG).
  let blob: Blob | null = null;
  for (const q of [0.85, 0.75, 0.6, 0.45]) {
    blob = await toBlob(canvas, "image/webp", q);
    if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", q);
    if (blob && blob.size <= MAX_BYTES) break;
  }
  if (!blob || blob.size > MAX_BYTES) throw new Error("A foto ficou grande demais. Tente outra.");

  return { blob, url: URL.createObjectURL(blob), width, height, gps };
}

function toBlob(c: HTMLCanvasElement, type: string, q: number) {
  return new Promise<Blob | null>((r) => c.toBlob(r, type, q));
}
