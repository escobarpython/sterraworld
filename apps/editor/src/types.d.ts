declare module "exifr/dist/mini.esm.mjs" {
  export function gps(input: Blob): Promise<{ latitude: number; longitude: number } | undefined>;
}
