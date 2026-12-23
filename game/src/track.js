// The Mango Bay circuit: curves, hills, palms, item rows, boost pads and the start grid.
import { SEG_LEN, RUMBLE } from "./config.js";

export const segments = [];
export let trackLength = 0;

function lastY() { return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y; }
function addSegment(curve, y) {
  const n = segments.length;
  segments.push({
    index: n, curve,
    p1: { world: { y: lastY(), z: n * SEG_LEN }, camera: {}, screen: {} },
    p2: { world: { y, z: (n + 1) * SEG_LEN }, camera: {}, screen: {} },
    sprites: [], karts: [], items: [], pads: [], puddles: [],
    color: Math.floor(n / RUMBLE) % 2,
    fog: 0, clip: 0, looped: false,
  });
}
function addRoad(enter, hold, leave, curve, dy) {
  const startY = lastY(), endY = startY + dy * SEG_LEN, total = enter + hold + leave;
  for (let n = 0; n < enter; n++) addSegment(curve * (n / enter), startY + (endY - startY) * (n / total));
  for (let n = 0; n < hold; n++) addSegment(curve, startY + (endY - startY) * ((enter + n) / total));
  for (let n = 0; n < leave; n++) addSegment(curve * (1 - n / leave), startY + (endY - startY) * ((enter + hold + n) / total));
}
const straight = (n = 25) => addRoad(n, n, n, 0, 0);
const bend = (n, curve, dy = 0) => addRoad(n, n, n, curve, dy);

export function buildTrack() {
  segments.length = 0;
  straight(18);                       // start / finish straight
  bend(30, 2.2, 14);                  // climb to the lighthouse
  bend(24, -3.4, -8);                 // harbour hairpin
  straight(16);
  bend(36, 4.6, 22);                  // mango grove sweeper
  bend(20, -2.0, -26);                // downhill to the beach
  straight(20);
  bend(28, -4.8, 6);                  // pier S-bends
  bend(28, 4.8, -6);
  bend(34, 3.0, 30);                  // volcano ridge
  bend(22, -5.2, -34);                // corkscrew drop
  straight(24);
  bend(26, 2.6, 0);                   // final corner onto the grid
  trackLength = segments.length * SEG_LEN;
  decorate();
  return segments;
}

function decorate() {
  for (let i = 8; i < segments.length; i += 4) {
    const s = segments[i];
    const side = i % 8 === 0 ? -1 : 1;
    s.sprites.push({ kind: i % 12 === 0 ? "lighthouse" : i % 6 === 0 ? "hut" : "palm", offset: side * (2.4 + (i % 5) * 0.35) });
    if (i % 16 === 0) s.sprites.push({ kind: "banner", offset: 0 });
  }
  // item rows: four glowing crates across the road
  for (let i = 60; i < segments.length; i += 55) {
    for (const off of [-0.72, -0.24, 0.24, 0.72]) segments[i].items.push({ offset: off, taken: 0 });
  }
  // boost pads on the racing line after slow corners
  for (const i of [150, 330, 470, 610]) if (segments[i]) segments[i].pads.push({ offset: 0.1 });
  // start grid paint + finish gantry
  segments[2].startLine = true;
  segments[3].gantry = true;
}

export function findSegment(z) {
  return segments[Math.floor(z / SEG_LEN) % segments.length];
}
export function wrapZ(z) {
  while (z >= trackLength) z -= trackLength;
  while (z < 0) z += trackLength;
  return z;
}
