(() => {
"use strict";
const cv = document.getElementById("game"), c = cv.getContext("2d"), start = document.getElementById("start");
const scoreEl = document.getElementById("score"), bestEl = document.getElementById("best");
const H = 400, G = 330, RED = "#e30613", GOLD = "#ffc21a", WINE = "#4a0d1c";
let W = 1120, on = false, last = 0, dist, vy, y, jumps, things, gap, coins, speed, best = 0;
try { best = +localStorage.getItem("idrisiajs-best") || 0; } catch { /* storage off */ }
bestEl.textContent = best;
function fit() { W = cv.clientWidth < 640 ? 620 : 1120; cv.width = W * 2; cv.height = H * 2; c.setTransform(2, 0, 0, 2, 0, 0); if (!on) draw(0); }
function reset() { dist = 0; vy = 0; y = 0; jumps = 0; things = []; gap = 500; coins = 0; speed = 360; }
const box = (x, yy, w, h, f) => { c.fillStyle = f; c.fillRect(x, yy, w, h); };
function hero(x, foot, t) {
  const run = on && y === 0 ? Math.sin(t / 55) * 9 : 5, b = foot - 26;
  box(x + 8 + run, b, 13, 26, "#000"); box(x + 31 - run, b, 13, 26, "#1b1b1f");
  box(x + 4, b - 34, 44, 36, "#17151b"); box(x + 20, b - 34, 12, 14, RED); box(x + 4, b - 6, 44, 5, GOLD);
  box(x + 6, b - 70, 40, 36, "#3a3440"); box(x + 6, b - 70, 13, 36, "#ddd6cf");
  c.fillStyle = "#fff"; c.beginPath();
  const sx = x + 34, sy = b - 55; c.moveTo(sx, sy - 9); c.lineTo(sx + 2.5, sy - 2.5); c.lineTo(sx + 8, sy); c.lineTo(sx + 2.5, sy + 2.5); c.lineTo(sx, sy + 9); c.lineTo(sx - 2.5, sy + 2.5); c.lineTo(sx - 8, sy); c.lineTo(sx - 2.5, sy - 2.5); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(x + 32, b - 47, 8, .3, 2.2); c.stroke();
  box(x - 6, b - 77, 64, 8, GOLD); box(x + 5, b - 105, 42, 28, "#8c1229"); box(x + 5, b - 85, 42, 7, GOLD);
  c.fillStyle = RED; c.beginPath(); c.moveTo(x + 8, b - 82); c.quadraticCurveTo(x - 10, b - 115, x + 4, b - 140); c.quadraticCurveTo(x + 20, b - 112, x + 18, b - 82); c.fill();
}
function crate(o) { const top = G - o.h; box(o.x, top, o.w, o.h, "#8a4b2a"); c.strokeStyle = "#5a2c17"; c.lineWidth = 6; c.strokeRect(o.x + 3, top + 3, o.w - 6, o.h - 6); c.beginPath(); c.moveTo(o.x + 5, top + 5); c.lineTo(o.x + o.w - 5, G - 5); c.stroke(); }
function stud(o) { if (o.got) return; box(o.x, o.y, 30, 22, GOLD); box(o.x + 6, o.y - 7, 18, 8, "#ffdf7a"); }
function draw(t) {
  box(0, 0, W, H, "#17040a");
  const far = (dist * .25) % 280;
  for (let i = -1; i < W / 280 + 1; i++) { const x = i * 280 - far; box(x, 90, 200, 240, "#270912"); for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) box(x + 12 + k * 26, 106 + r * 74, 18, 52, (k + r) % 3 ? "#3a0f1c" : "#54152a"); }
  box(0, G, W, H - G, RED);
  const near = dist % 84; for (let i = -1; i < W / 84 + 1; i++) box(i * 84 - near, G - 7, 46, 8, RED);
  things.forEach((o) => o.k ? stud(o) : crate(o));
  hero(120, G - 6 - y, t);
}
function add() {
  const tall = Math.random() < .35 && dist > 1800, w = Math.random() < .3 && dist > 3000 ? 104 : 54;
  things.push({ x: W + 40, w, h: tall ? 92 : 56 });
  if (Math.random() < .75) things.push({ k: 1, x: W + 40 + w / 2 - 15, y: G - (tall ? 215 : 180), w: 30, h: 22 });
  gap = 330 + speed * .35 + Math.random() * 320;
}
function over() {
  on = false; const s = score(); if (s > best) { best = s; bestEl.textContent = s; try { localStorage.setItem("idrisiajs-best", s); } catch { /* storage off */ } }
  start.lastElementChild.textContent = "Caught at " + s + ". Run again"; start.hidden = false;
}
const score = () => Math.floor(dist / 20) + coins * 25;
function tick(t) {
  if (!on) return;
  const dt = Math.min((t - last) / 1000, .034); last = t;
  speed = Math.min(360 + dist / 55, 760); dist += speed * dt; gap -= speed * dt;
  if (gap <= 0) add();
  vy -= 2300 * dt; y += vy * dt; if (y <= 0) { y = 0; vy = 0; jumps = 0; }
  const x1 = 128, x2 = 164, foot = G - y, head = foot - 118;
  for (const o of things) {
    o.x -= speed * dt;
    if (o.x < x2 && o.x + o.w > x1) {
      if (o.k) { if (!o.got && o.y < foot && o.y + o.h > head) { o.got = 1; coins++; } }
      else if (y < o.h - 8) { draw(t); scoreEl.textContent = score(); over(); return; }
    }
  }
  things = things.filter((o) => o.x > -140);
  scoreEl.textContent = score(); draw(t); requestAnimationFrame(tick);
}
function go() { reset(); on = true; start.hidden = true; last = performance.now(); cv.focus({ preventScroll: true }); requestAnimationFrame(tick); }
function jump() { if (on && jumps < 2) { vy = jumps ? 720 : 860; jumps++; } }
start.addEventListener("click", go);
cv.addEventListener("pointerdown", (e) => { e.preventDefault(); on ? jump() : start.hidden || go(); });
cv.addEventListener("keydown", (e) => { if (e.code === "Space" || e.code === "ArrowUp") { e.preventDefault(); if (!e.repeat) on ? jump() : go(); } });
document.addEventListener("visibilitychange", () => { last = performance.now(); });
addEventListener("resize", fit);
reset(); fit();
})();
