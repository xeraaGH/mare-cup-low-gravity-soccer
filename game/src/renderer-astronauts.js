// Renderer, part two: astronaut players, the ball and its shadow, dust, aim arrow.
// One job: make kits, height and speed readable at a glance, even shrunk small.
import { TEAMS } from "./match-state.js";
import { roundRect } from "./renderer-moon-pitch.js";

export function drawPlayersAndBall(ctx, match, input) {
  drawBallTrailAndShadow(ctx, match);
  const sorted = [...match.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawAstronautPlayer(ctx, match, p);
  drawBall(ctx, match);
  drawRegolithDust(ctx, match);
  if (input && match.phase === "play" && match.owner && match.owner.team === 0)
    drawAimArrow(ctx, match, input);
}

function drawAstronautPlayer(ctx, match, p) {
  const team = TEAMS[p.team];
  const lift = p.hopHeight + (p.dive > 0 ? 12 : 0);
  const y = p.y - lift;
  const speed = Math.hypot(p.vx, p.vy);
  const lean = Math.max(-0.28, Math.min(0.28, p.vx * 0.0012));
  // Shadow stays on the regolith while the astronaut floats above it.
  ctx.fillStyle = "rgba(10,12,18,0.42)";
  ctx.beginPath(); ctx.ellipse(p.x + lift * 0.35, p.y + 15, 17 - lift * 0.12, 6, 0, 0, 6.29); ctx.fill();
  if (p === match.controlled && match.phase === "play") {
    ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 15, 23, 8.5, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = "#ffe066";
    ctx.beginPath(); ctx.moveTo(p.x - 8, y - 52); ctx.lineTo(p.x + 8, y - 52); ctx.lineTo(p.x, y - 41); ctx.closePath(); ctx.fill();
  }
  if (p === match.owner) {
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 15, 19, 7.4, 0, 0, 6.29); ctx.stroke();
  }
  ctx.save(); ctx.translate(p.x, y); ctx.rotate(lean + (p.dive > 0 ? p.diveDirY * 0.85 : 0));
  const stride = Math.sin(p.hop) * (speed > 12 ? 9 : 2);
  // Legs in white suit trousers with kit-coloured boots, mid-bound.
  ctx.strokeStyle = "#eef3f7"; ctx.lineWidth = 7.5; ctx.lineCap = "round";
  leg(ctx, -5, 8, -7 + stride, 22); leg(ctx, 5, 8, 7 - stride, 22);
  ctx.fillStyle = team.dark;
  ctx.beginPath(); ctx.ellipse(-7 + stride, 24, 6, 3.6, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(7 - stride, 24, 6, 3.6, 0, 0, 6.29); ctx.fill();
  // Life-support backpack behind the torso.
  ctx.fillStyle = "#c7d0da"; roundRect(ctx, -13, -16, 26, 24, 6); ctx.fill();
  ctx.fillStyle = team.kit; ctx.fillRect(-13, -16, 26, 5);
  // Torso: the kit. Cyan with a white sash against orange with a dark sash.
  ctx.fillStyle = team.kit; roundRect(ctx, -12, -14, 24, 26, 8); ctx.fill();
  ctx.save(); roundRect(ctx, -12, -14, 24, 26, 8); ctx.clip();
  ctx.fillStyle = team.trim;
  ctx.beginPath(); ctx.moveTo(-14, 4); ctx.lineTo(14, -12); ctx.lineTo(14, -3); ctx.lineTo(-14, 13); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = team.dark; ctx.lineWidth = 2; roundRect(ctx, -12, -14, 24, 26, 8); ctx.stroke();
  // Arms swing against the bound; the keeper's gloves are oversized on purpose.
  const armSwing = Math.cos(p.hop) * (speed > 12 ? 7 : 2);
  ctx.strokeStyle = team.kit; ctx.lineWidth = 6.4;
  leg(ctx, -11, -8, -17, 4 + armSwing); leg(ctx, 11, -8, 17, 4 - armSwing);
  ctx.fillStyle = p.role === "GK" ? "#ffe066" : "#f2f5f8";
  const glove = p.role === "GK" ? 6.4 : 4.4;
  ctx.beginPath(); ctx.arc(-17, 5 + armSwing, glove, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(17, 5 - armSwing, glove, 0, 6.29); ctx.fill();
  // Helmet: white shell, big gold visor, team stripe over the crown.
  ctx.fillStyle = "#f6f9fc"; ctx.beginPath(); ctx.arc(0, -24, 12.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#9aa7b4"; ctx.lineWidth = 1.8; ctx.stroke();
  const visor = ctx.createLinearGradient(-8, -32, 8, -16);
  visor.addColorStop(0, "#ffe9a3"); visor.addColorStop(0.55, "#e0a52e"); visor.addColorStop(1, "#8a5a10");
  ctx.fillStyle = visor; ctx.beginPath(); ctx.ellipse(0, -23, 8.6, 7.4, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.beginPath(); ctx.ellipse(-3.4, -27, 3.2, 1.9, -0.6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = team.kit; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.arc(0, -24, 12.5, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
  if (p.kickAnim > 0) {
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 10, 21, -0.5, 0.7); ctx.stroke();
  }
  ctx.restore();
  drawStaminaPip(ctx, p, y);
  ctx.fillStyle = "rgba(6,10,18,0.72)";
  const label = `${p.role} ${p.name}`;
  ctx.font = "700 11px Verdana, sans-serif"; const w = ctx.measureText(label).width + 10;
  roundRect(ctx, p.x - w / 2, y - 56, w, 15, 7); ctx.fill();
  ctx.fillStyle = team.kit; ctx.textAlign = "center"; ctx.fillText(label, p.x, y - 44.5);
}
function leg(ctx, x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }

function drawStaminaPip(ctx, p, y) {
  if (p.stamina > 0.82) return;
  ctx.fillStyle = "rgba(6,10,18,0.66)"; roundRect(ctx, p.x - 15, y + 28, 30, 5, 2.5); ctx.fill();
  ctx.fillStyle = p.stamina > 0.45 ? "#7ee787" : "#ffb84d";
  roundRect(ctx, p.x - 14, y + 29, 28 * p.stamina, 3, 1.5); ctx.fill();
}

function drawBallTrailAndShadow(ctx, match) {
  for (const t of match.trail) {
    ctx.globalAlpha = Math.max(0, t.life) * 0.5;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(t.x, t.y - t.z, 4.5, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const b = match.ball;
  // The shadow is the height gauge: far below the ball means it is still rising.
  ctx.fillStyle = "rgba(8,10,16,0.5)";
  ctx.beginPath(); ctx.ellipse(b.x + b.z * 0.32, b.y + 9, Math.max(5, 12 - b.z * 0.05), 4.4, 0, 0, 6.29); ctx.fill();
  if (b.z > 14) {
    ctx.strokeStyle = "rgba(255,255,255,0.4)"; ctx.lineWidth = 1.6; ctx.setLineDash([3, 5]);
    ctx.beginPath(); ctx.moveTo(b.x, b.y - b.z + 10); ctx.lineTo(b.x + b.z * 0.32, b.y + 9); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBall(ctx, match) {
  const b = match.ball;
  const scale = 1 + b.z * 0.0035;
  const r = 11.5 * scale, y = b.y - b.z;
  const body = ctx.createRadialGradient(b.x - 4, y - 5, 2, b.x, y, r);
  body.addColorStop(0, "#ffffff"); body.addColorStop(0.75, "#e8eef4"); body.addColorStop(1, "#aeb9c4");
  ctx.fillStyle = body; ctx.beginPath(); ctx.arc(b.x, y, r, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#22303e"; ctx.lineWidth = 1.8; ctx.stroke();
  const rot = match.time * (2 + Math.hypot(b.vx, b.vy) * 0.012);
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * Math.PI * 2) / 5;
    ctx.fillStyle = i % 2 ? "#ff7a1a" : "#19d3e6";
    ctx.beginPath();
    ctx.ellipse(b.x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.58, r * 0.3, r * 0.22, a, 0, 6.29);
    ctx.fill();
  }
  ctx.fillStyle = "#22303e"; ctx.beginPath(); ctx.arc(b.x, y, r * 0.26, 0, 6.29); ctx.fill();
}

function drawRegolithDust(ctx, match) {
  for (const d of match.dust) {
    ctx.globalAlpha = Math.min(0.55, d.life * 0.5);
    ctx.fillStyle = "#d8dade";
    ctx.beginPath(); ctx.arc(d.x, d.y - d.z, d.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawAimArrow(ctx, match, input) {
  const o = match.owner;
  const angle = Math.atan2(input.mouseY - o.y, input.mouseX - o.x);
  const length = match.charging ? 54 + match.charge * 120 : 58;
  const ex = o.x + Math.cos(angle) * length, ey = o.y + Math.sin(angle) * length;
  ctx.strokeStyle = match.charging ? (match.charge > 0.82 ? "#ff5252" : "#ffe066") : "rgba(255,255,255,0.75)";
  ctx.lineWidth = match.charging ? 5 : 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(o.x + Math.cos(angle) * 24, o.y + Math.sin(angle) * 24); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.fillStyle = ctx.strokeStyle;
  ctx.save(); ctx.translate(ex, ey); ctx.rotate(angle);
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-5, -7); ctx.lineTo(-5, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  if (match.charging) {
    ctx.fillStyle = "rgba(6,10,18,0.75)"; roundRect(ctx, o.x - 34, o.y - 78, 68, 11, 5); ctx.fill();
    ctx.fillStyle = match.charge > 0.82 ? "#ff5252" : "#ffe066";
    roundRect(ctx, o.x - 32, o.y - 76, 64 * match.charge, 7, 3.5); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "700 10px Verdana, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(match.charge > 0.82 ? "TOO HOT — OVER THE BAR" : "SHOT POWER", o.x, o.y - 84);
  }
}
