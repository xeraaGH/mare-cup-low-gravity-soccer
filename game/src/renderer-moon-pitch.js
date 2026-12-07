// Renderer, part one: black sky, Earth, crater rim, regolith pitch, goals, crowd.
// One job: paint the place. Players and HUD live in their own renderer modules.
import { VIEW, PITCH, GOAL, BOX, SIX_YARD } from "./pitch-geometry.js";
import { crowdBounceHeight } from "./crowd-and-audio.js";

const STARS = Array.from({ length: 170 }, (_, i) => ({
  x: (i * 173.3) % VIEW.width, y: (i * 97.7) % 190, r: (i % 3) * 0.55 + 0.6, tw: i * 0.7,
}));
const CRATERS = Array.from({ length: 26 }, (_, i) => ({
  x: PITCH.left + ((i * 211.7) % PITCH.width), y: PITCH.top + ((i * 131.3) % PITCH.height),
  rx: 16 + (i % 5) * 9, ry: 5 + (i % 4) * 2.4,
}));
const ROCKS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 149.9) % VIEW.width, y: 150 + ((i * 83.1) % 550), r: 1 + (i % 4),
}));

export function drawMoonScene(ctx, match) {
  drawBlackSkyAndEarth(ctx, match);
  drawCraterRimAndHabitat(ctx, match);
  drawRegolithPitch(ctx, match);
  drawPitchMarkings(ctx);
  drawGoals(ctx, match);
  drawCrowdOfAstronauts(ctx, match);
}

function drawBlackSkyAndEarth(ctx, match) {
  ctx.fillStyle = "#04060c"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const s of STARS) {
    ctx.globalAlpha = 0.45 + 0.5 * Math.abs(Math.sin(match.time * 0.7 + s.tw));
    ctx.fillStyle = "#dfeaff"; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Earth hangs huge and blue over the far touchline: the whole point of playing up here.
  const ex = 1086, ey = 78, er = 54;
  const glow = ctx.createRadialGradient(ex, ey, er * 0.7, ex, ey, er * 2.1);
  glow.addColorStop(0, "rgba(90,160,255,0.34)"); glow.addColorStop(1, "rgba(90,160,255,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(ex, ey, er * 2.1, 0, 6.29); ctx.fill();
  const sea = ctx.createRadialGradient(ex - 18, ey - 20, 8, ex, ey, er);
  sea.addColorStop(0, "#9fd8ff"); sea.addColorStop(0.55, "#2f7fe0"); sea.addColorStop(1, "#123f7d");
  ctx.fillStyle = sea; ctx.beginPath(); ctx.arc(ex, ey, er, 0, 6.29); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.arc(ex, ey, er, 0, 6.29); ctx.clip();
  ctx.fillStyle = "#57b06a";
  blob(ctx, ex - 26, ey - 14, 26, 15); blob(ctx, ex + 16, ey + 8, 30, 18); blob(ctx, ex - 4, ey + 30, 20, 11);
  ctx.fillStyle = "rgba(255,255,255,0.82)";
  blob(ctx, ex - 12, ey - 30, 34, 8); blob(ctx, ex + 22, ey - 6, 30, 7); blob(ctx, ex - 26, ey + 22, 28, 7);
  ctx.fillStyle = "rgba(2,8,24,0.42)"; ctx.beginPath(); ctx.arc(ex + 30, ey + 6, er, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(170,215,255,0.8)"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(ex, ey, er, 0, 6.29); ctx.stroke();
  ctx.fillStyle = "#cfe6ff"; ctx.font = "700 12px Verdana, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("E A R T H", ex, ey - er - 10);
}
function blob(ctx, x, y, rx, ry) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.4, 0, 6.29); ctx.fill(); }

function drawCraterRimAndHabitat(ctx, match) {
  ctx.fillStyle = "#3c4048";
  ctx.beginPath(); ctx.moveTo(0, 168);
  for (let x = 0; x <= VIEW.width; x += 64) ctx.lineTo(x, 138 + Math.sin(x * 0.011) * 17 + ((x * 7) % 13));
  ctx.lineTo(VIEW.width, 176); ctx.lineTo(0, 176); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#565b64";
  ctx.beginPath(); ctx.moveTo(0, 176);
  for (let x = 0; x <= VIEW.width; x += 64) ctx.lineTo(x, 152 + Math.sin(x * 0.011 + 0.6) * 13);
  ctx.lineTo(VIEW.width, 182); ctx.lineTo(0, 182); ctx.closePath(); ctx.fill();
  // Habitat domes and a lander watch from behind the far touchline.
  for (const [hx, hr] of [[150, 34], [224, 24], [1010, 27]]) {
    ctx.fillStyle = "#cfd6de"; ctx.beginPath(); ctx.arc(hx, 152, hr, Math.PI, 0); ctx.fill();
    ctx.fillStyle = "#ffd977"; ctx.fillRect(hx - 9, 134, 7, 9); ctx.fillRect(hx + 4, 134, 7, 9);
    ctx.strokeStyle = "#8b95a1"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, 152, hr, Math.PI, 0); ctx.stroke();
  }
  ctx.fillStyle = "#e8edf2"; ctx.fillRect(876, 104, 44, 30);
  ctx.fillStyle = "#ffb84d"; ctx.fillRect(876, 126, 44, 8);
  ctx.strokeStyle = "#aeb8c2"; ctx.lineWidth = 3;
  for (const lx of [882, 914]) { ctx.beginPath(); ctx.moveTo(lx, 134); ctx.lineTo(lx - 8, 160); ctx.stroke(); }
  ctx.fillStyle = "#39424e"; ctx.fillRect(890, 112, 16, 12);
  const blink = Math.sin(match.time * 4) > 0;
  ctx.fillStyle = blink ? "#ff5252" : "#7a2020";
  ctx.beginPath(); ctx.arc(898, 98, 4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#aeb8c2"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(898, 134); ctx.lineTo(898, 102); ctx.stroke();
}

function drawRegolithPitch(ctx, match) {
  const ground = ctx.createLinearGradient(0, 150, 0, VIEW.height);
  ground.addColorStop(0, "#6d7076"); ground.addColorStop(0.5, "#83868c"); ground.addColorStop(1, "#5d6066");
  ctx.fillStyle = ground; ctx.fillRect(0, 150, VIEW.width, VIEW.height - 150);
  for (const r of ROCKS) {
    ctx.fillStyle = "rgba(40,42,48,0.5)";
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 1.7, r.r, 0.3, 0, 6.29); ctx.fill();
  }
  // Raked regolith stripes, alternating pale and dark grey like mown grass remembered from home.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.075)" : "rgba(10,12,18,0.085)";
    ctx.fillRect(PITCH.left + (PITCH.width / 12) * i, PITCH.top, PITCH.width / 12, PITCH.height);
  }
  for (const c of CRATERS) {
    ctx.strokeStyle = "rgba(52,54,60,0.35)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(c.x, c.y, c.rx, c.ry, 0.2, 0, 6.29); ctx.stroke();
    ctx.strokeStyle = "rgba(235,238,242,0.20)";
    ctx.beginPath(); ctx.ellipse(c.x, c.y - 2, c.rx, c.ry, 0.2, Math.PI, 6.29); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(20,22,28,0.55)"; ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left - 14, PITCH.top - 14, PITCH.width + 28, PITCH.height + 28);
}

function drawPitchMarkings(ctx) {
  ctx.strokeStyle = "#f4f8ff"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);
  line(ctx, PITCH.cx, PITCH.top, PITCH.cx, PITCH.bottom);
  ctx.beginPath(); ctx.arc(PITCH.cx, PITCH.cy, 72, 0, 6.29); ctx.stroke();
  dot(ctx, PITCH.cx, PITCH.cy, 5);
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.left : PITCH.right;
    const inward = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + inward * BOX.width), BOX.top, BOX.width, BOX.bottom - BOX.top);
    ctx.strokeRect(Math.min(gx, gx + inward * SIX_YARD.width), SIX_YARD.top, SIX_YARD.width, SIX_YARD.bottom - SIX_YARD.top);
    dot(ctx, gx + inward * 104, PITCH.cy, 4);
    ctx.beginPath();
    ctx.arc(gx + inward * 104, PITCH.cy, 58, side === 0 ? -0.94 : Math.PI - 0.94, side === 0 ? 0.94 : Math.PI + 0.94);
    ctx.stroke();
  }
  for (const [cx, cy, a0] of [[PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
                              [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, -Math.PI / 2]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2); ctx.stroke();
  }
}
function line(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function dot(ctx, x, y, r) { ctx.fillStyle = "#f4f8ff"; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill(); }

function drawGoals(ctx, match) {
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.left : PITCH.right;
    const outward = side === 0 ? -1 : 1;
    const backX = gx + outward * GOAL.depth;
    ctx.fillStyle = "rgba(210,230,255,0.16)";
    ctx.fillRect(Math.min(gx, backX), GOAL.mouthTop, GOAL.depth, GOAL.mouthBottom - GOAL.mouthTop);
    ctx.strokeStyle = "rgba(230,242,255,0.55)"; ctx.lineWidth = 1.2;
    for (let i = 0; i <= 4; i++) line(ctx, gx + outward * (GOAL.depth / 4) * i, GOAL.mouthTop, gx + outward * (GOAL.depth / 4) * i, GOAL.mouthBottom);
    for (let i = 0; i <= 6; i++) {
      const y = GOAL.mouthTop + ((GOAL.mouthBottom - GOAL.mouthTop) / 6) * i;
      line(ctx, gx, y, backX, y);
    }
    ctx.strokeStyle = side === 0 ? "#19d3e6" : "#ff7a1a"; ctx.lineWidth = 7;
    line(ctx, gx, GOAL.mouthTop, gx, GOAL.mouthBottom);
    ctx.lineWidth = 4; line(ctx, gx, GOAL.mouthTop, backX, GOAL.mouthTop); line(ctx, gx, GOAL.mouthBottom, backX, GOAL.mouthBottom);
    line(ctx, backX, GOAL.mouthTop, backX, GOAL.mouthBottom);
    for (const py of [GOAL.mouthTop, GOAL.mouthBottom]) {
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(gx, py, GOAL.postRadius + 2, 0, 6.29); ctx.fill();
    }
    // Corner flags are little solar beacons; they blink so a winger can find the line.
    ctx.fillStyle = Math.sin(match.time * 3 + side) > 0 ? "#ffe066" : "#c9a227";
    ctx.beginPath(); ctx.arc(gx, PITCH.top - 6, 5, 0, 6.29); ctx.arc(gx, PITCH.bottom + 6, 5, 0, 6.29); ctx.fill();
  }
}

function drawCrowdOfAstronauts(ctx, match) {
  // Two rows of suited spectators along the near touchline, bouncing in slow motion.
  for (let i = 0; i < 46; i++) {
    const x = 52 + i * 26.5;
    const row = i % 2;
    const y = 690 - row * 17 - crowdBounceHeight(match, i);
    const kit = i % 3 === 0 ? "#19d3e6" : i % 3 === 1 ? "#ff7a1a" : "#e8edf2";
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(x, 694 - row * 17, 9, 3, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = kit; roundRect(ctx, x - 7, y - 8, 14, 15, 5); ctx.fill();
    ctx.fillStyle = "#f2f5f8"; ctx.beginPath(); ctx.arc(x, y - 14, 7.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = "#d99a26"; ctx.beginPath(); ctx.ellipse(x, y - 13, 5, 4.2, 0, 0, 6.29); ctx.fill();
    if (match.crowdExcitement > 0.62) {
      ctx.strokeStyle = kit; ctx.lineWidth = 3.4; ctx.lineCap = "round";
      line(ctx, x - 7, y - 4, x - 13, y - 16); line(ctx, x + 7, y - 4, x + 13, y - 16);
    }
  }
}
export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
