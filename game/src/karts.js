// Kart physics, rival AI, drifting, collisions and race positions.
import { MAX_SPEED, RACERS, clamp, overlap } from "./config.js";
import { findSegment, trackLength, wrapZ } from "./track.js";

export function makeKarts() {
  return RACERS.map((r, i) => ({
    ...r, id: i,
    z: i === 0 ? -2100 : -1750 + Math.floor((i - 1) / 2) * 620, // player at back of two-wide grid
    x: i % 2 === 0 ? -0.45 : 0.45,
    speed: 0, lap: 1, progress: -i * 10,
    item: null, boost: 0, shield: 0, spin: 0, drift: 0, finished: 0,
    wobble: Math.random() * 10,
  }));
}

export function updatePlayer(p, dt, input, state) {
  const seg = findSegment(wrapZ(p.z));
  const speedPct = p.speed / MAX_SPEED;
  const steer = 2.1 * dt * (0.35 + speedPct);
  if (input.left) p.x -= steer;
  if (input.right) p.x += steer;
  p.drift = input.drift && Math.abs(input.steer) > 0 && speedPct > 0.45 ? input.steer : 0;
  if (p.drift) p.x += p.drift * steer * 0.55;
  p.x -= seg.curve * speedPct * dt * 0.62;        // centrifugal pull
  const offRoad = Math.abs(p.x) > 1.02;
  const top = MAX_SPEED * (p.boost > 0 ? 1.42 : offRoad ? 0.42 : 1);
  if (input.up) p.speed += MAX_SPEED * dt * (p.boost > 0 ? 0.9 : 0.42);
  else if (input.down) p.speed -= MAX_SPEED * dt * 0.85;
  else p.speed -= MAX_SPEED * dt * 0.16;
  if (p.spin > 0) p.speed = Math.min(p.speed, MAX_SPEED * 0.18);
  p.speed = clamp(p.speed, 0, top);
  advance(p, dt, state);
  p.x = clamp(p.x, -2.3, 2.3);
}

export function updateRival(k, dt, state, t) {
  const seg = findSegment(wrapZ(k.z));
  const rubber = clamp(1 + (state.karts[0].progress - k.progress) / 90000, 0.94, 1.06);
  const target = MAX_SPEED * k.skill * rubber * (k.boost > 0 ? 1.35 : 1) * (k.spin > 0 ? 0.2 : 1);
  k.speed += clamp(target - k.speed, -MAX_SPEED * dt, MAX_SPEED * dt * 0.35);
  const line = clamp(-seg.curve * 0.16 + Math.sin(t * 0.7 + k.wobble) * 0.35, -0.8, 0.8);
  k.x += clamp(line - k.x, -dt * 0.9, dt * 0.9);
  advance(k, dt, state);
}

function advance(k, dt, state) {
  const before = wrapZ(k.z);
  k.z += k.speed * dt;
  k.progress += k.speed * dt;
  if (before > trackLength * 0.9 && wrapZ(k.z) < trackLength * 0.1 && k.speed > 0) {
    k.lap += 1;
    if (k.id === 0) state.onPlayerLap?.(k.lap);
  }
  k.boost = Math.max(0, k.boost - dt);
  k.shield = Math.max(0, k.shield - dt);
  k.spin = Math.max(0, k.spin - dt);
}

export function collide(player, karts, state) {
  for (const k of karts) {
    if (k.id === 0) continue;
    const dz = wrapZ(k.z) - wrapZ(player.z);
    if (Math.abs(dz) < 260 && overlap(player.x, 0.55, k.x, 0.55, 0.8)) {
      if (player.shield > 0 && k.spin === 0) { k.spin = 1.4; state.onHit?.(k); }
      else if (player.speed > k.speed) { player.speed = k.speed * 0.86; player.x += player.x < k.x ? -0.08 : 0.08; }
    }
  }
}

export function racePosition(karts) {
  const sorted = [...karts].sort((a, b) => b.progress - a.progress);
  return sorted.findIndex((k) => k.id === 0) + 1;
}
export function standings(karts) {
  return [...karts].sort((a, b) => b.progress - a.progress);
}
