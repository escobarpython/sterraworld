import "server-only";
import { cacheLife } from "next/cache";
import type { Pin } from "./types";
import { mockPins } from "./mock-pins";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Lê pins aprovados via PostgREST (sem SDK: um fetch basta e não pesa no cliente).
// A RLS garante que anon só vê status = 'approved'.
export async function getApprovedPins(limit = 500): Promise<Pin[]> {
  "use cache";
  cacheLife("minutes");
  if (!url || !key) return mockPins.slice(0, limit);
  const res = await fetch(
    `${url}/rest/v1/pins?select=id,photo_url,lat,lng,caption,is_cutout,created_at&status=eq.approved&order=created_at.desc&limit=${limit}`,
    { headers: key.startsWith("sb_") ? { apikey: key } : { apikey: key, Authorization: `Bearer ${key}` } },
  );
  if (!res.ok) return [];
  return res.json();
}
