import { createHmac, randomUUID } from "node:crypto";
import sharp from "sharp";
import { cleanCaption, MAX_BYTES, parseCoord, sniffImage } from "@/lib/validate";
import { deletePhoto, insertPin, rateLimitHit, supabaseConfigured, uploadPhoto } from "@/lib/supabase-admin";

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });
const ok = (extra: Record<string, unknown> = {}) => Response.json({ ok: true, ...extra });

export async function POST(req: Request) {
  // Corta cedo corpos enormes (antes de ler tudo na memória).
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES + 64 * 1024) return fail(413, "A foto passou de 2 MB.");

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return fail(400, "Envio inválido. Tente de novo.");
  }

  // Honeypot preenchido: finge sucesso para não ensinar o robô.
  const hp = form.get("website");
  if (typeof hp === "string" && hp !== "") return ok();

  if (process.env.TURNSTILE_ENABLED === "true") {
    const passed = await verifyTurnstile(form.get("cf-turnstile-response"), clientIp(req));
    if (!passed) return fail(400, "Não conseguimos confirmar que você é humano. Recarregue e tente de novo.");
  }

  const photo = form.get("photo");
  if (!(photo instanceof File) || photo.size === 0) return fail(400, "Escolha uma foto.");
  if (photo.size > MAX_BYTES) return fail(413, "A foto passou de 2 MB.");
  const bytes = new Uint8Array(await photo.arrayBuffer());
  if (!sniffImage(bytes)) return fail(415, "Formato não aceito. Use JPEG, PNG ou WebP.");

  const lat = parseCoord(form.get("lat"), -90, 90);
  const lng = parseCoord(form.get("lng"), -180, 180);
  if (lat === null || lng === null) return fail(400, "Marque o local do adesivo no mapa.");

  const caption = cleanCaption(form.get("caption"));
  if (caption === "too-long") return fail(400, "A legenda pode ter até 140 caracteres.");

  // O recorte (etapa 5) só é aceito se a imagem tiver canal alfa de verdade.
  const wantsCutout = form.get("is_cutout") === "true";

  // Rate limit antes do trabalho pesado.
  const secret = process.env.IP_HASH_SECRET;
  if (supabaseConfigured) {
    if (!secret || secret.length < 32) {
      console.error("IP_HASH_SECRET ausente ou curto");
      return fail(500, "O servidor está mal configurado. Avise o Pedro.");
    }
    const ipHash = createHmac("sha256", secret).update(clientIp(req)).digest("hex");
    try {
      if (!(await rateLimitHit(ipHash))) {
        return fail(429, "Muitos envios seguidos. Tente de novo daqui a uma hora.");
      }
    } catch (e) {
      console.error(e);
      return fail(503, "Não deu para salvar agora. Tente de novo em instantes.");
    }
  }

  // Re-codifica no servidor: garante WebP, tira qualquer metadado e limita o tamanho.
  let webp: Uint8Array;
  let isCutout = false;
  try {
    const img = sharp(bytes, { limitInputPixels: 40_000_000 }).rotate();
    const meta = await img.metadata();
    isCutout = wantsCutout && Boolean(meta.hasAlpha);
    webp = await img
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82, alphaQuality: 90 })
      .toBuffer();
  } catch {
    return fail(415, "Não conseguimos ler essa imagem. Tente outra foto.");
  }

  const id = randomUUID();
  // Aprovação automática: decidida só por variável de ambiente do servidor.
  const status = process.env.AUTO_APPROVE === "true" ? "approved" : "pending";

  if (!supabaseConfigured) {
    // Modo de teste local: tudo validado, nada gravado.
    console.info(`[modo de teste] pin ${id} ok: ${lat},${lng} ${webp.length}B cutout=${isCutout}`);
    return ok({ test: true });
  }

  try {
    const photo_url = await uploadPhoto(id, webp);
    try {
      await insertPin({ id, photo_url, lat, lng, caption, is_cutout: isCutout, status });
    } catch (e) {
      await deletePhoto(id);
      throw e;
    }
  } catch (e) {
    console.error(e);
    return fail(503, "Não deu para salvar agora. Tente de novo em instantes.");
  }

  return ok({ approved: status === "approved" });
}

function clientIp(req: Request) {
  // Na Vercel, x-real-ip é definido pela borda e não pode ser forjado pelo cliente.
  return (
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "0.0.0.0"
  );
}

async function verifyTurnstile(token: FormDataEntryValue | null, ip: string) {
  if (typeof token !== "string" || !token) return false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY ?? "", response: token, remoteip: ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}
