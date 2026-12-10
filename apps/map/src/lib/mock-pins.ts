import type { Pin } from "./types";

// Pins falsos para desenvolver sem Supabase. Fotos de picsum.photos.
const spots: [number, number, string][] = [
  [-23.5614, -46.6559, "Paulista, num poste"],
  [-22.9711, -43.1822, "Copacabana"],
  [-15.7939, -47.8828, "Esplanada"],
  [-30.0346, -51.2177, "Porto Alegre"],
  [38.7139, -9.1394, "Lisboa, Alfama"],
  [41.3874, 2.1686, "Barcelona"],
  [52.52, 13.405, "Berlim, perto do muro"],
  [51.5072, -0.1276, "Londres"],
  [40.7128, -74.006, "NYC, metrô"],
  [34.0522, -118.2437, "LA"],
  [35.6762, 139.6503, "Shibuya"],
  [-33.8688, 151.2093, "Sydney"],
  [19.4326, -99.1332, "CDMX"],
  [-34.6037, -58.3816, "Buenos Aires"],
];

export const mockPins: Pin[] = spots.map(([lat, lng, caption], i) => ({
  id: `mock-${i}`,
  photo_url: `https://picsum.photos/seed/sterra${i}/400/400`,
  lat,
  lng,
  caption,
  is_cutout: false,
  created_at: new Date(Date.UTC(2026, 10, 1 + i)).toISOString(),
}));
