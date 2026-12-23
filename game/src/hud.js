// HUD, title screen, countdown, lap banners and the finish podium.
import { ITEM_LABEL, LAPS, VIEW } from "./config.js";
import { standings } from "./karts.js";
import { trackLength } from "./track.js";

const W = VIEW.width, H = VIEW.height;
function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = "#073b4cd9"; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3; ctx.stroke();
}
function text(ctx, s, x, y, size, color = "#fff", align = "left", weight = 900) {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px "Trebuchet MS",Verdana,sans-serif`;
  ctx.textAlign = align; ctx.fillText(s, x, y);
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}.${Math.floor((s % 1) * 10)}`;

export function drawHud(ctx, state) {
  const p = state.karts[0];
  panel(ctx, 24, 20, 300, 104);
  text(ctx, `LAP ${Math.min(p.lap, LAPS)}/${LAPS}`, 44, 66, 42, "#ffd166");
  text(ctx, fmtTime(state.time), 44, 104, 28, "#a5f3fc");
  panel(ctx, W - 324, 20, 300, 104);
  text(ctx, `${state.position}${["st", "nd", "rd"][state.position - 1] || "th"} / 8`, W - 44, 70, 46, "#fff", "right");
  text(ctx, `${Math.round(p.speed / 62)} km/h`, W - 44, 106, 27, "#a5f3fc", "right");
  // item slot
  panel(ctx, W / 2 - 150, 18, 300, 76, 38);
  text(ctx, p.item ? ITEM_LABEL[p.item] : "— no item —", W / 2, 68, 30, p.item ? "#ffe66d" : "#94a3b8", "center");
  if (p.item) text(ctx, "SPACE / click to use", W / 2, 116, 18, "#e2e8f0", "center", 700);
  // progress rail with every kart
  panel(ctx, 24, H - 64, W - 48, 42, 21);
  for (const k of state.karts) {
    const frac = ((k.progress % trackLength) + trackLength) % trackLength / trackLength;
    const x = 54 + frac * (W - 108);
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(x, H - 43, k.id === 0 ? 13 : 9, 0, 7); ctx.fill();
    ctx.strokeStyle = "#073b4c"; ctx.lineWidth = 2; ctx.stroke();
    if (k.id === 0) text(ctx, "YOU", x, H - 66, 16, "#ffd166", "center");
  }
  text(ctx, "🏁", W - 52, H - 32, 26, "#fff", "center");
  if (state.banner && state.time < state.bannerUntil) {
    ctx.fillStyle = "#00000055"; ctx.fillRect(0, 250, W, 110);
    text(ctx, state.banner, W / 2, 326, 72, "#ffd166", "center");
  }
}

export function drawTitle(ctx, state, t) {
  ctx.fillStyle = "#073b4c66"; ctx.fillRect(0, 0, W, H);
  text(ctx, "🥭 MANGO BAY", W / 2, 150, 96, "#ffd166", "center");
  text(ctx, "KART CUP", W / 2, 248, 96, "#ffffff", "center");
  text(ctx, "3 laps · 8 racers · chili boosts, bubble shields & glue puddles", W / 2, 300, 30, "#a5f3fc", "center", 700);
  panel(ctx, W / 2 - 360, 340, 720, 190);
  text(ctx, "⬆ / W  accelerate      ⬇ / S  brake", W / 2, 396, 30, "#fff", "center", 700);
  text(ctx, "⬅ ➡ / A D  steer      SHIFT  drift for boost lines", W / 2, 442, 30, "#fff", "center", 700);
  text(ctx, "SPACE / click  use item      R  restart      M  mute", W / 2, 488, 30, "#fff", "center", 700);
  if (Math.sin(t * 4) > -0.25) text(ctx, "▶  PRESS ENTER OR CLICK TO RACE  ◀", W / 2, 612, 42, "#80ed99", "center");
}

export function drawCountdown(ctx, n) {
  ctx.fillStyle = "#00000044"; ctx.fillRect(0, 0, W, H);
  text(ctx, n > 0 ? String(n) : "GO!", W / 2, 400, 190, n > 0 ? "#ffd166" : "#80ed99", "center");
  text(ctx, "On the grid at Mango Bay — cross the finish first!", W / 2, 470, 32, "#fff", "center", 700);
}

export function drawFinish(ctx, state) {
  ctx.fillStyle = "#073b4cbb"; ctx.fillRect(0, 0, W, H);
  const rows = standings(state.karts);
  const place = rows.findIndex((k) => k.id === 0) + 1;
  text(ctx, place === 1 ? "🏆 YOU WIN THE MANGO BAY CUP!" : `🏁 FINISHED ${place}${["st", "nd", "rd"][place - 1] || "th"}`,
    W / 2, 128, 64, "#ffd166", "center");
  text(ctx, `Your time ${fmtTime(state.time)}`, W / 2, 178, 32, "#a5f3fc", "center", 700);
  panel(ctx, W / 2 - 320, 210, 640, 380);
  rows.forEach((k, i) => {
    const y = 268 + i * 42;
    ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(W / 2 - 250, y - 10, 15, 0, 7); ctx.fill();
    text(ctx, `${i + 1}.  ${k.name}`, W / 2 - 215, y, 32, k.id === 0 ? "#ffd166" : "#fff");
    text(ctx, i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "", W / 2 + 255, y, 30, "#fff", "right");
  });
  text(ctx, "Press ENTER to race again", W / 2, 660, 34, "#80ed99", "center");
}
