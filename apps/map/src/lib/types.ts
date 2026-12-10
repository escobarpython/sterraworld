export type Pin = {
  id: string;
  photo_url: string;
  lat: number;
  lng: number;
  caption: string | null;
  is_cutout: boolean;
  created_at: string;
};
