// Item crates, boost pads, glue puddles and the four comeback items.
import { ITEMS, overlap } from "./config.js";
import { findSegment, segments, wrapZ } from "./track.js";

export function pickupAndHazards(player, karts, state, now) {
  const seg = findSegment(wrapZ(player.z));
  for (const box of seg.items) {
    if (box.taken > now) continue;
    if (!player.item && overlap(player.x, 0.5, box.offset, 0.34)) {
      box.taken = now + 6;
      // comeback weighting: trailing racers draw stronger items
      const pos = state.position;
      player.item = pos >= 6 ? ITEMS[Math.floor(Math.random() * 2)]
        : ITEMS[Math.floor(Math.random() * ITEMS.length)];
      state.onPickup?.(player.item);
    }
  }
  for (const pad of seg.pads) {
    if (overlap(player.x, 0.55, pad.offset, 0.5) && player.boost === 0) {
      player.boost = 1.6; state.onBoost?.();
    }
  }
  for (const puddle of seg.puddles) {
    if (overlap(player.x, 0.5, puddle.offset, 0.42) && player.spin === 0 && player.shield === 0) {
      player.spin = 1.5; state.onSpin?.();
    }
  }
  // rivals occasionally drop glue and boost themselves
  for (const k of karts) {
    if (k.id === 0 || k.speed < 1000) continue;
    if (Math.random() < 0.0006) findSegment(wrapZ(k.z)).puddles.push({ offset: k.x });
    if (Math.random() < 0.0008) k.boost = 1.8;
  }
  for (const s of segments) if (s.puddles.length > 3) s.puddles.splice(0, s.puddles.length - 3);
}

export function useItem(player, karts, state) {
  if (!player.item) return;
  const item = player.item;
  player.item = null;
  if (item === "chili-boost") player.boost = 2.6;
  if (item === "bubble-shield") player.shield = 6;
  if (item === "glue-puddle") findSegment(wrapZ(player.z)).puddles.push({ offset: player.x });
  if (item === "mango-magnet") {
    // pull toward the kart ahead and slingshot past it
    const ahead = karts.filter((k) => k.progress > player.progress)
      .sort((a, b) => a.progress - b.progress)[0];
    player.boost = 3.2;
    if (ahead) player.x += (ahead.x - player.x) * 0.6;
  }
  state.onUseItem?.(item);
}
