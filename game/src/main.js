// Mango Bay Kart Cup: game loop, race state machine and screenshot scenes (?shot=grid|race|item|finish).
import { LAPS, MAX_SPEED } from "./config.js";
import { buildTrack } from "./track.js";
import { collide, makeKarts, racePosition, updatePlayer, updateRival } from "./karts.js";
import { pickupAndHazards, useItem } from "./items.js";
import { renderRace } from "./render.js";
import { drawCountdown, drawFinish, drawHud, drawTitle } from "./hud.js";
import { bindInput, input, readSteer } from "./input.js";
import { engineSound, sfx, startAudio } from "./audio.js";

buildTrack();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const state = {
  screen: "title", karts: makeKarts(), time: 0, countdown: 3.6,
  position: 8, steerVis: 0, banner: "", bannerUntil: 0, muted: false,
  onPickup: () => sfx.pickup(), onBoost: () => sfx.boost(), onSpin: () => sfx.spin(),
  onHit: () => sfx.hit(), onUseItem: () => sfx.boost(),
  onPlayerLap: (lap) => {
    if (lap === LAPS) showBanner("FINAL LAP!");
    else if (lap > LAPS) finishRace();
    else showBanner(`LAP ${lap}`);
  },
};
function showBanner(s) { state.banner = s; state.bannerUntil = state.time + 2.2; }
function resetRace() {
  state.karts = makeKarts(); state.time = 0; state.position = 8;
  state.countdown = 3.6; state.screen = "countdown"; state.banner = "";
}
function finishRace() {
  state.screen = "finish"; sfx.fanfare(); engineSound(0, false);
}

bindInput(canvas, {
  onKey: (code) => {
    startAudio();
    if (code === "Enter" && (state.screen === "title" || state.screen === "finish")) resetRace();
    if (code === "Space" && state.screen === "race") useItem(state.karts[0], state.karts, state);
    if (code === "KeyR") resetRace();
    if (code === "KeyM") state.muted = !state.muted;
  },
  onClick: () => {
    startAudio();
    if (state.screen === "title" || state.screen === "finish") resetRace();
    else if (state.screen === "race") useItem(state.karts[0], state.karts, state);
  },
});

function step(dt, t) {
  const player = state.karts[0];
  if (state.screen === "countdown") {
    const before = Math.ceil(state.countdown);
    state.countdown -= dt;
    if (Math.ceil(state.countdown) !== before && state.countdown > -0.6) sfx.count(state.countdown <= 0);
    if (state.countdown <= -0.7) { state.screen = "race"; showBanner("GO!"); }
    return;
  }
  if (state.screen !== "race") return;
  state.time += dt;
  const steer = readSteer();
  state.steerVis = steer;
  updatePlayer(player, dt, { ...input, left: steer < -0.15, right: steer > 0.15, steer }, state);
  for (const k of state.karts) if (k.id !== 0) updateRival(k, dt, state, t);
  collide(player, state.karts, state);
  state.position = racePosition(state.karts);
  pickupAndHazards(player, state.karts, state, state.time);
  engineSound(state.muted ? 0 : player.speed / MAX_SPEED, !state.muted);
}

// Screenshot scenes: stage the real game at grid, mid-race, item pickup and finish.
function stageShot(name) {
  resetRace();
  const p = state.karts[0];
  if (name === "grid") { state.screen = "countdown"; state.countdown = 2.4; return; }
  state.screen = "race";
  const secs = name === "finish" ? 0 : name === "item" ? 26 : 15;
  input.up = true;
  for (let i = 0; i < secs * 60; i++) {
    // simple autopilot: stay near the racing line
    input.left = p.x > 0.25; input.right = p.x < -0.25;
    step(1 / 60, i / 60);
  }
  input.up = input.left = input.right = false;
  if (name === "item") { p.item = "chili-boost"; p.boost = 2; showBanner("🌶 CHILI BOOST!"); }
  if (name === "race") showBanner("LAP 2");
  if (name === "finish") {
    p.lap = LAPS; p.progress = Math.max(...state.karts.map((k) => k.progress)) + 5000;
    state.time = 187.4; state.screen = "finish";
  }
  state.position = racePosition(state.karts);
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (!shot) step(dt, t);
  renderRace(ctx, state, t);
  if (state.screen === "title") { drawHud(ctx, state); drawTitle(ctx, state, t); }
  else if (state.screen === "countdown") { drawHud(ctx, state); drawCountdown(ctx, Math.ceil(state.countdown)); }
  else if (state.screen === "finish") { drawHud(ctx, state); drawFinish(ctx, state); }
  else drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
