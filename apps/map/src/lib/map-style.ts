import type { ExpressionSpecification, StyleSpecification } from "maplibre-gl";

// Estilo "Sterra" sobre os tiles vetoriais gratuitos da OpenFreeMap (schema OpenMapTiles).
// Preto + roxo. De longe: só o globo e os países. Aproximando, aparecem
// cidades, bairros, ruas, nomes de rua, parques e prédios.

const C = {
  space: "#05030a",
  water: "#040209",
  land: "#1e1638",
  park: "#221a42",
  building: "#241a3d",
  border: "#4a3576",
  roadMinor: "#2a2045",
  roadMajor: "#4b3680",
  roadHighway: "#7c4dd6",
  label: "#b9a6ec",
  labelStrong: "#efe8ff",
  halo: "#05030a",
};

const name: ExpressionSpecification = ["coalesce", ["get", "name:pt"], ["get", "name"]];
const font = (w: "Regular" | "Bold") => [`Noto Sans ${w}`];

export function sterraStyle(): StyleSpecification {
  return {
    version: 8,
    projection: { type: "globe" },
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      omt: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
    },
    sky: {
      "sky-color": C.space,
      "horizon-color": "#6d28d9",
      "fog-color": C.space,
      "atmosphere-blend": ["interpolate", ["linear"], ["zoom"], 0, 0.9, 5, 0.4, 7, 0],
    },
    layers: [
      { id: "land", type: "background", paint: { "background-color": C.land } },
      {
        id: "park",
        type: "fill",
        source: "omt",
        "source-layer": "park",
        minzoom: 8,
        paint: { "fill-color": C.park },
      },
      { id: "water", type: "fill", source: "omt", "source-layer": "water", paint: { "fill-color": C.water } },
      {
        id: "building",
        type: "fill",
        source: "omt",
        "source-layer": "building",
        minzoom: 14,
        paint: { "fill-color": C.building, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0, 15, 0.9] },
      },
      {
        id: "road-minor",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 12,
        filter: ["in", ["get", "class"], ["literal", ["minor", "service", "street", "path", "pedestrian"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": C.roadMinor,
          "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 12, 0.5, 16, 4, 18, 10],
        },
      },
      {
        id: "road-major",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 7,
        filter: ["in", ["get", "class"], ["literal", ["primary", "secondary", "tertiary", "trunk"]]],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": C.roadMajor,
          "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 7, 0.4, 12, 1.5, 16, 7, 18, 14],
        },
      },
      {
        id: "road-highway",
        type: "line",
        source: "omt",
        "source-layer": "transportation",
        minzoom: 5,
        filter: ["==", ["get", "class"], "motorway"],
        layout: { "line-cap": "round", "line-join": "round" },
        paint: {
          "line-color": C.roadHighway,
          "line-width": ["interpolate", ["exponential", 1.5], ["zoom"], 5, 0.5, 10, 1.5, 16, 8, 18, 16],
          "line-opacity": 0.85,
        },
      },
      {
        id: "borders",
        type: "line",
        source: "omt",
        "source-layer": "boundary",
        filter: ["all", ["==", ["get", "admin_level"], 2], ["!=", ["get", "maritime"], 1]],
        paint: { "line-color": C.border, "line-width": 0.8 },
      },
      {
        id: "road-names",
        type: "symbol",
        source: "omt",
        "source-layer": "transportation_name",
        minzoom: 13,
        layout: {
          "symbol-placement": "line",
          "text-field": name,
          "text-font": font("Regular"),
          "text-size": ["interpolate", ["linear"], ["zoom"], 13, 10, 17, 13],
        },
        paint: { "text-color": C.label, "text-halo-color": C.halo, "text-halo-width": 1.2 },
      },
      {
        id: "neighbourhoods",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 11,
        filter: ["in", ["get", "class"], ["literal", ["suburb", "quarter", "neighbourhood"]]],
        layout: {
          "text-field": name,
          "text-font": font("Regular"),
          "text-size": ["interpolate", ["linear"], ["zoom"], 11, 10, 15, 13],
          "text-transform": "uppercase",
          "text-letter-spacing": 0.1,
          "text-max-width": 8,
        },
        paint: { "text-color": C.label, "text-opacity": 0.75, "text-halo-color": C.halo, "text-halo-width": 1.2 },
      },
      {
        id: "towns",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 7,
        filter: ["in", ["get", "class"], ["literal", ["town", "village"]]],
        layout: {
          "text-field": name,
          "text-font": font("Regular"),
          "text-size": ["interpolate", ["linear"], ["zoom"], 7, 10, 12, 14],
        },
        paint: { "text-color": C.label, "text-halo-color": C.halo, "text-halo-width": 1.4 },
      },
      {
        id: "cities",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        minzoom: 3,
        filter: ["==", ["get", "class"], "city"],
        layout: {
          "text-field": name,
          "text-font": font("Bold"),
          "text-size": ["interpolate", ["linear"], ["zoom"], 3, 10, 8, 15, 12, 18],
          "symbol-sort-key": ["coalesce", ["get", "rank"], 99],
        },
        paint: { "text-color": C.labelStrong, "text-halo-color": C.halo, "text-halo-width": 1.6 },
      },
      {
        id: "countries",
        type: "symbol",
        source: "omt",
        "source-layer": "place",
        maxzoom: 7,
        filter: ["==", ["get", "class"], "country"],
        layout: {
          "text-field": name,
          "text-font": font("Bold"),
          "text-size": 11,
          "text-letter-spacing": 0.12,
          "text-transform": "uppercase",
        },
        paint: { "text-color": C.label, "text-opacity": 0.8, "text-halo-color": C.halo, "text-halo-width": 1 },
      },
    ],
  };
}
