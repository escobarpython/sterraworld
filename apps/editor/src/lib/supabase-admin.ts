import "server-only";

// Acesso de escrita ao Supabase via REST, só no servidor, com a service role.
// Sem SDK: são três chamadas e não precisamos do resto.

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const supabaseConfigured = Boolean(url && key);

// Chaves novas (sb_secret_…) não são JWT: vão só no header apikey.
// Chaves antigas (JWT service_role) também precisam do Authorization.
function headers(extra: Record<string, string> = {}): Record<string, string> {
  const auth: Record<string, string> = key!.startsWith("sb_") ? {} : { Authorization: `Bearer ${key}` };
  return { apikey: key!, ...auth, ...extra };
}

export async function rateLimitHit(ipHash: string): Promise<boolean> {
  const res = await fetch(`${url}/rest/v1/rpc/rate_limit_hit`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify({ p_ip_hash: ipHash, p_max: 30, p_window: "1 hour" }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`rate_limit_hit ${res.status}`);
  return (await res.json()) === true;
}

export async function uploadPhoto(id: string, webp: Uint8Array): Promise<string> {
  const path = `${id}.webp`;
  const res = await fetch(`${url}/storage/v1/object/pin-photos/${path}`, {
    method: "POST",
    headers: headers({ "Content-Type": "image/webp", "x-upsert": "false", "cache-control": "31536000" }),
    body: webp as BodyInit,
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`upload ${res.status}`);
  return `${url}/storage/v1/object/public/pin-photos/${path}`;
}

export async function deletePhoto(id: string) {
  await fetch(`${url}/storage/v1/object/pin-photos/${id}.webp`, {
    method: "DELETE",
    headers: headers(),
    cache: "no-store",
  }).catch(() => {});
}

export async function insertPin(pin: {
  id: string;
  photo_url: string;
  lat: number;
  lng: number;
  caption: string | null;
  is_cutout: boolean;
  status: "pending" | "approved";
}) {
  // status é decidido aqui no servidor (AUTO_APPROVE), nunca vem do cliente.
  const res = await fetch(`${url}/rest/v1/pins`, {
    method: "POST",
    headers: headers({ "Content-Type": "application/json", Prefer: "return=minimal" }),
    body: JSON.stringify(pin),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`insert ${res.status}`);
}
