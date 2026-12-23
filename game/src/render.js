// Pseudo-3D renderer: sky, sea, volcano, road polygons, sprites and karts.
import { CAM_DEPTH, CAM_H, DRAW, ROAD_W, SEG_LEN, VIEW, clamp } from "./config.js";
import { findSegment, segments, trackLength, wrapZ } from "./track.js";

const W = VIEW.width, H = VIEW.height;
function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}
function project(p, camX, camY, camZ) {
  p.camera.x = (p.world.x || 0) - camX;
  p.camera.y = p.world.y - camY;
  p.camera.z = p.world.z - camZ;
  p.screen.scale = CAM_DEPTH / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + p.screen.scale * p.camera.x * W / 2);
  p.screen.y = Math.round(H / 2 - p.screen.scale * p.camera.y * H / 2);
  p.screen.w = Math.round(p.screen.scale * ROAD_W * W / 2);
}

export function drawSky(ctx, curveShift, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 80);
  g.addColorStop(0, "#2a9d8f"); g.addColorStop(0.55, "#7fd8e8"); g.addColorStop(1, "#fef3c7");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // sun + clouds
  ctx.fillStyle = "#fff7ae"; ctx.beginPath(); ctx.arc(1080 - curveShift * 0.4, 92, 46, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffffffcc";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 - curveShift * (1 + i * 0.2) - t * 4) % 1500 + 1500) % 1500 - 100;
    const cy = 52 + (i % 3) * 38;
    ctx.beginPath(); ctx.ellipse(cx, cy, 74, 22, 0, 0, 7); ctx.ellipse(cx + 44, cy + 6, 52, 17, 0, 0, 7); ctx.fill();
  }
  // volcano + sea
  ctx.fillStyle = "#5b7a68";
  ctx.beginPath(); ctx.moveTo(90 - curveShift, 302); ctx.lineTo(300 - curveShift, 120); ctx.lineTo(520 - curveShift, 302); ctx.fill();
  ctx.fillStyle = "#e76f51"; ctx.beginPath(); ctx.moveTo(272 - curveShift, 150); ctx.lineTo(300 - curveShift, 120); ctx.lineTo(330 - curveShift, 150); ctx.fill();
  ctx.fillStyle = "#118ab2"; ctx.fillRect(0, 288, W, 46);
  ctx.fillStyle = "#ffffff88";
  for (let i = 0; i < 24; i++) ctx.fillRect((i * 173 + t * 30) % W, 296 + (i % 4) * 8, 34, 3);
}

function drawKart(ctx, x, y, scale, kart, steerVis, t) {
  const w = 190 * scale, h = 118 * scale;
  if (w < 4) return;
  const bob = Math.sin(t * 18 + kart.id * 2) * h * 0.02;
  const lean = steerVis * w * 0.06;
  ctx.save(); ctx.translate(x + lean, y + bob);
  // shadow + wheels
  ctx.fillStyle = "#00000044"; ctx.beginPath(); ctx.ellipse(0, 0, w * 0.52, h * 0.13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#1f2430";
  for (const [wx, wy, ww, wh] of [[-0.46, -0.30, 0.20, 0.34], [0.28, -0.30, 0.20, 0.34], [-0.40, -0.62, 0.15, 0.26], [0.26, -0.62, 0.15, 0.26]])
    ctx.fillRect(wx * w, wy * h, ww * w, wh * h);
  // body
  ctx.fillStyle = kart.color;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, -h * 0.18); ctx.lineTo(-w * 0.30, -h * 0.58); ctx.lineTo(w * 0.30, -h * 0.58);
  ctx.lineTo(w * 0.42, -h * 0.18); ctx.lineTo(w * 0.34, -h * 0.02); ctx.lineTo(-w * 0.34, -h * 0.02);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff55"; ctx.fillRect(-w * 0.30, -h * 0.58, w * 0.60, h * 0.10);
  // seat, driver, helmet
  ctx.fillStyle = kart.suit; ctx.fillRect(-w * 0.17, -h * 0.92, w * 0.34, h * 0.42);
  ctx.fillStyle = "#f2c29b"; ctx.beginPath(); ctx.arc(0, -h * 1.02, w * 0.15, 0, 7); ctx.fill();
  ctx.fillStyle = kart.color; ctx.beginPath(); ctx.arc(0, -h * 1.08, w * 0.17, Math.PI, 0); ctx.fill();
  ctx.fillRect(-w * 0.17, -h * 1.10, w * 0.34, h * 0.07);
  // spoiler + exhaust flames when boosting
  ctx.fillStyle = kart.suit; ctx.fillRect(-w * 0.36, -h * 0.80, w * 0.72, h * 0.09); ctx.fillRect(-w * 0.30, -h * 0.80, w * 0.07, h * 0.24); ctx.fillRect(w * 0.23, -h * 0.80, w * 0.07, h * 0.24);
  if (kart.boost > 0) {
    ctx.fillStyle = "#ff9f1c";
    for (const ex of [-0.22, 0.14]) {
      ctx.beginPath(); ctx.moveTo(ex * w, -h * 0.05); ctx.lineTo((ex + 0.05) * w, h * (0.28 + Math.random() * 0.2));
      ctx.lineTo((ex + 0.10) * w, -h * 0.05); ctx.fill();
    }
  }
  if (kart.shield > 0) {
    ctx.strokeStyle = "#a5f3fc"; ctx.lineWidth = Math.max(2, w * 0.03);
    ctx.beginPath(); ctx.ellipse(0, -h * 0.55, w * 0.58, h * 0.72, 0, 0, 7); ctx.stroke();
  }
  if (kart.spin > 0) {
    ctx.fillStyle = "#fff"; ctx.font = `bold ${Math.max(12, w * 0.22)}px Trebuchet MS`;
    ctx.textAlign = "center"; ctx.fillText("💫", 0, -h * 1.35);
  }
  ctx.restore();
}

function drawSprite(ctx, kind, x, y, scale) {
  const s = scale;
  if (kind === "palm") {
    const h = 520 * s; if (h < 6) return;
    ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = Math.max(2, 26 * s);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40 * s, y - h * 0.6, x + 90 * s, y - h); ctx.stroke();
    ctx.strokeStyle = "#1d9e62"; ctx.lineWidth = Math.max(2, 17 * s);
    for (let i = 0; i < 6; i++) {
      const a = -0.4 - i * 0.5;
      ctx.beginPath(); ctx.moveTo(x + 90 * s, y - h);
      ctx.quadraticCurveTo(x + 90 * s + Math.cos(a) * 190 * s, y - h + Math.sin(a) * 120 * s - 60 * s,
        x + 90 * s + Math.cos(a) * 300 * s, y - h + Math.sin(a) * 190 * s + 70 * s); ctx.stroke();
    }
  } else if (kind === "hut") {
    const w = 420 * s, h = 300 * s; if (w < 8) return;
    ctx.fillStyle = "#f4e1c1"; ctx.fillRect(x - w / 2, y - h * 0.7, w, h * 0.7);
    ctx.fillStyle = "#c1443c"; ctx.beginPath();
    ctx.moveTo(x - w * 0.62, y - h * 0.7); ctx.lineTo(x, y - h * 1.25); ctx.lineTo(x + w * 0.62, y - h * 0.7); ctx.fill();
    ctx.fillStyle = "#5b3a29"; ctx.fillRect(x - w * 0.12, y - h * 0.48, w * 0.24, h * 0.48);
  } else if (kind === "lighthouse") {
    const w = 200 * s, h = 900 * s; if (h < 10) return;
    for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? "#e63946" : "#fff"; ctx.fillRect(x - w / 2 + i * w * 0.04, y - h * (i + 1) / 5, w - i * w * 0.08, h / 5); }
    ctx.fillStyle = "#ffd166"; ctx.fillRect(x - w * 0.22, y - h * 1.12, w * 0.44, h * 0.12);
  } else if (kind === "banner") {
    const w = 1500 * s; if (w < 30) return;
    ctx.fillStyle = "#073b4c"; ctx.fillRect(x - w / 2, y - 760 * s, w, 150 * s);
    ctx.fillStyle = "#ffd166"; ctx.font = `900 ${Math.max(10, 92 * s)}px Trebuchet MS`; ctx.textAlign = "center";
    ctx.fillText("🥭 MANGO BAY", x, y - 650 * s);
  }
}

export function renderRace(ctx, state, t) {
  const player = state.karts[0];
  const base = findSegment(wrapZ(player.z));
  const basePct = (wrapZ(player.z) % SEG_LEN) / SEG_LEN;
  const playerSeg = findSegment(wrapZ(player.z + CAM_H));
  const playerPct = ((player.z + CAM_H) % SEG_LEN) / SEG_LEN;
  const playerY = playerSeg.p1.world.y + (playerSeg.p2.world.y - playerSeg.p1.world.y) * playerPct;
  let maxY = H, x = 0, dx = -(base.curve * basePct);
  drawSky(ctx, clamp(dx * 8, -160, 160), t);
  ctx.fillStyle = "#2f9e44"; ctx.fillRect(0, 330, W, H - 330);

  for (let n = 0; n < DRAW; n++) {
    const seg = segments[(base.index + n) % segments.length];
    seg.looped = seg.index < base.index;
    seg.fog = Math.pow(n / DRAW, 2);
    seg.clip = maxY;
    const camZ = wrapZ(player.z) - (seg.looped ? trackLength : 0);
    project(seg.p1, player.x * ROAD_W - x, playerY + CAM_H, camZ);
    project(seg.p2, player.x * ROAD_W - x - dx, playerY + CAM_H, camZ);
    x += dx; dx += seg.curve;
    if (seg.p1.camera.z <= CAM_DEPTH || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
    const c = seg.color;
    const grass = c ? "#37b24d" : "#2f9e44";
    const sand = c ? "#f2d492" : "#e9c46a";
    const road = seg.startLine ? "#f8f9fa" : c ? "#4a4e69" : "#43465e";
    const rumble = c ? "#e63946" : "#ffffff";
    ctx.fillStyle = grass; ctx.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y);
    const r1 = seg.p1.screen.w / 7, r2 = seg.p2.screen.w / 7;
    const l1 = seg.p1.screen.w / 34, l2 = seg.p2.screen.w / 34;
    poly(ctx, seg.p1.screen.x - seg.p1.screen.w - r1 * 2.2, seg.p1.screen.y, seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y, seg.p2.screen.x - seg.p2.screen.w - r2 * 2.2, seg.p2.screen.y, sand);
    poly(ctx, seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y, seg.p1.screen.x + seg.p1.screen.w + r1 * 2.2, seg.p1.screen.y,
      seg.p2.screen.x + seg.p2.screen.w + r2 * 2.2, seg.p2.screen.y, seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y, sand);
    poly(ctx, seg.p1.screen.x - seg.p1.screen.w - r1, seg.p1.screen.y, seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y, seg.p2.screen.x - seg.p2.screen.w - r2, seg.p2.screen.y, rumble);
    poly(ctx, seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y, seg.p1.screen.x + seg.p1.screen.w + r1, seg.p1.screen.y,
      seg.p2.screen.x + seg.p2.screen.w + r2, seg.p2.screen.y, seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y, rumble);
    poly(ctx, seg.p1.screen.x - seg.p1.screen.w, seg.p1.screen.y, seg.p1.screen.x + seg.p1.screen.w, seg.p1.screen.y,
      seg.p2.screen.x + seg.p2.screen.w, seg.p2.screen.y, seg.p2.screen.x - seg.p2.screen.w, seg.p2.screen.y, road);
    if (c && !seg.startLine) {
      poly(ctx, seg.p1.screen.x - l1, seg.p1.screen.y, seg.p1.screen.x + l1, seg.p1.screen.y,
        seg.p2.screen.x + l2, seg.p2.screen.y, seg.p2.screen.x - l2, seg.p2.screen.y, "#ffe8a3");
    }
    if (seg.startLine) { // chequered finish line
      for (let i = 0; i < 10; i++) {
        const fx1 = seg.p1.screen.x - seg.p1.screen.w + (2 * seg.p1.screen.w * i) / 10;
        const fx2 = seg.p2.screen.x - seg.p2.screen.w + (2 * seg.p2.screen.w * i) / 10;
        poly(ctx, fx1, seg.p1.screen.y, fx1 + seg.p1.screen.w / 5, seg.p1.screen.y,
          fx2 + seg.p2.screen.w / 5, seg.p2.screen.y, fx2, seg.p2.screen.y, i % 2 ? "#111" : "#fff");
      }
    }
    maxY = seg.p1.screen.y;
  }

  // sprites, items, pads, puddles and rival karts, far to near
  for (let n = DRAW - 1; n >= 0; n--) {
    const seg = segments[(base.index + n) % segments.length];
    for (const spr of seg.sprites) {
      const sx = seg.p1.screen.x + seg.p1.screen.scale * spr.offset * ROAD_W * W / 2;
      drawSprite(ctx, spr.kind, sx, seg.p1.screen.y, seg.p1.screen.scale * W / 2 / 1000);
    }
    for (const pad of seg.pads) {
      const sx = seg.p1.screen.x + seg.p1.screen.scale * pad.offset * ROAD_W * W / 2;
      const w = seg.p1.screen.w * 0.34;
      poly(ctx, sx - w, seg.p1.screen.y, sx + w, seg.p1.screen.y,
        seg.p2.screen.x + seg.p2.screen.scale * pad.offset * ROAD_W * W / 2 + seg.p2.screen.w * 0.34, seg.p2.screen.y,
        seg.p2.screen.x + seg.p2.screen.scale * pad.offset * ROAD_W * W / 2 - seg.p2.screen.w * 0.34, seg.p2.screen.y, "#22d3ee");
    }
    for (const puddle of seg.puddles) {
      const sx = seg.p1.screen.x + seg.p1.screen.scale * puddle.offset * ROAD_W * W / 2;
      ctx.fillStyle = "#b45309"; ctx.beginPath();
      ctx.ellipse(sx, seg.p1.screen.y, seg.p1.screen.w * 0.16, Math.max(2, seg.p1.screen.w * 0.035), 0, 0, 7); ctx.fill();
    }
    for (const box of seg.items) {
      if (box.taken > state.time) continue;
      const sx = seg.p1.screen.x + seg.p1.screen.scale * box.offset * ROAD_W * W / 2;
      const s = seg.p1.screen.w * 0.055;
      if (s < 3) continue;
      const bobY = seg.p1.screen.y - s * 1.5 + Math.sin(t * 4 + box.offset * 9) * s * 0.16;
      ctx.save(); ctx.translate(sx, bobY); ctx.rotate(Math.sin(t * 2.4) * 0.18);
      const g = ctx.createLinearGradient(-s, -s, s, s);
      g.addColorStop(0, "#ffe66d"); g.addColorStop(0.5, "#ff8fab"); g.addColorStop(1, "#4cc9f0");
      ctx.fillStyle = g; ctx.fillRect(-s / 2, -s / 2, s, s);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = Math.max(1.5, s * 0.07); ctx.strokeRect(-s / 2, -s / 2, s, s);
      ctx.fillStyle = "#073b4c"; ctx.font = `900 ${s * 0.72}px Trebuchet MS`; ctx.textAlign = "center";
      ctx.fillText("?", 0, s * 0.27);
      ctx.restore();
    }
    for (const kart of state.karts) {
      if (kart.id === 0) continue;
      if (findSegment(wrapZ(kart.z)) !== seg) continue;
      const pct = (wrapZ(kart.z) % SEG_LEN) / SEG_LEN;
      const scale = seg.p1.screen.scale + (seg.p2.screen.scale - seg.p1.screen.scale) * pct;
      const sx = seg.p1.screen.x + (seg.p2.screen.x - seg.p1.screen.x) * pct + scale * kart.x * ROAD_W * W / 2;
      const sy = seg.p1.screen.y + (seg.p2.screen.y - seg.p1.screen.y) * pct;
      if (sy < seg.clip + 40) drawKart(ctx, sx, sy, scale * W / 2 / 1000, kart, 0, t);
    }
  }

  // player kart, big in the foreground
  const bounce = Math.abs(player.x) > 1.02 && player.speed > 1000 ? Math.sin(t * 40) * 4 : 0;
  drawKart(ctx, W / 2, H - 70 + bounce, 1.12, player, state.steerVis, t);
  if (player.boost > 0) { // speed lines
    ctx.strokeStyle = "#ffffffaa"; ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const y = (i * 97 + t * 900) % H, side = i % 2 ? 1 : -1;
      ctx.beginPath(); ctx.moveTo(W / 2 + side * (330 + (i % 5) * 55), y);
      ctx.lineTo(W / 2 + side * (420 + (i % 5) * 55), y + 26); ctx.stroke();
    }
  }
}
