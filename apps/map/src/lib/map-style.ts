import type { StyleSpecification } from "maplibre-gl";

// Estilo mínimo sobre os tiles vetoriais gratuitos da OpenFreeMap (schema OpenMapTiles).
// Só terra, água, fronteiras sutis e nomes de país discretos.
export function sterraStyle(dark: boolean): StyleSpecification {
  const c = dark
    ? { land: "#23262b", water: "#111317", border: "#3a3e45", label: "#6b7079", space: "#08090b" }
    : { land: "#efe9dd", water: "#bcd3e0", border: "#d4cbb8", label: "#8f8878", space: "#f7f5f0" };
  return {
    version: 8,
    projection: { type: "globe" },
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
    },
    sky: {
      "sky-color": c.space,
      "horizon-color": c.space,
      "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.6, 5, 0.3, 7, 0],
    },
    layers: [
      { id: "land", type: "background", paint: { "background-color": c.land } },
      { id: "water", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": c.water } },
      {
        id: "borders",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": c.border, "line-width": 0.6 },
      },
      {
        id: "countries",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        filter: ["==", ["get", "class"], "country"],
        layout: {
          "text-field": ["coalesce", ["get", "name:pt"], ["get", "name"]],
          "text-font": ["Noto Sans Regular"],
          "text-size": 11,
          "text-letter-spacing": 0.08,
          "text-transform": "uppercase",
        },
        paint: { "text-color": c.label, "text-opacity": 0.7 },
      },
    ],
  };
}
