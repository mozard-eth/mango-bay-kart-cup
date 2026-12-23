// Keyboard and mouse input: steering, drift, items, restart and mute.
export const input = { up: false, down: false, left: false, right: false, drift: false, steer: 0 };
export const pressed = new Set();
const MAP = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ShiftLeft: "drift", ShiftRight: "drift",
};
export function bindInput(canvas, hooks) {
  addEventListener("keydown", (e) => {
    if (MAP[e.code]) { input[MAP[e.code]] = true; e.preventDefault(); }
    if (!e.repeat) { pressed.add(e.code); hooks.onKey?.(e.code); }
    if (e.code === "Space") e.preventDefault();
  });
  addEventListener("keyup", (e) => { if (MAP[e.code]) input[MAP[e.code]] = false; });
  canvas.addEventListener("pointerdown", (e) => hooks.onClick?.(e));
  addEventListener("pointermove", (e) => {
    // mouse steering: lean toward the pointer when it is held down
    if (e.buttons) input.steer = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2.4));
  });
  addEventListener("pointerup", () => { input.steer = 0; });
}
export function readSteer() {
  const keys = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  return keys !== 0 ? keys : input.steer;
}
