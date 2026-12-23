// Mango Bay Kart Cup: shared constants for track, karts, items and race rules.
export const VIEW = { width: 1280, height: 720, horizon: 300 };
export const SEG_LEN = 200;            // world units per road segment
export const RUMBLE = 3;               // segments per colour band
export const DRAW = 90;                // segments drawn ahead
export const ROAD_W = 2100;            // half road width in world units
export const CAM_H = 1150;
export const CAM_DEPTH = 0.84;
export const MAX_SPEED = SEG_LEN * 62;
export const LAPS = 3;
export const RACERS = [
  { name: "You", color: "#ffcf3f", suit: "#e63946", skill: 1.0 },
  { name: "Pippa", color: "#ff6b9d", suit: "#7b2d8b", skill: 0.985 },
  { name: "Bram", color: "#4cc9f0", suit: "#123c69", skill: 0.975 },
  { name: "Suki", color: "#80ed99", suit: "#14532d", skill: 0.965 },
  { name: "Otto", color: "#f4845f", suit: "#5f370e", skill: 0.955 },
  { name: "Lila", color: "#b388ff", suit: "#311b92", skill: 0.945 },
  { name: "Rocco", color: "#ffd166", suit: "#6a040f", skill: 0.935 },
  { name: "Nina", color: "#90e0ef", suit: "#023e8a", skill: 0.925 },
];
export const ITEMS = ["chili-boost", "bubble-shield", "glue-puddle", "mango-magnet"];
export const ITEM_LABEL = {
  "chili-boost": "🌶 Chili Boost",
  "bubble-shield": "🫧 Bubble Shield",
  "glue-puddle": "🍯 Glue Puddle",
  "mango-magnet": "🥭 Mango Magnet",
};
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const overlap = (x1, w1, x2, w2, pct = 1) => {
  const h1 = (w1 * pct) / 2, h2 = (w2 * pct) / 2;
  return x1 - h1 < x2 + h2 && x1 + h1 > x2 - h2;
};
