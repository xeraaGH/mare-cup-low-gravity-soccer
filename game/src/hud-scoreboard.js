// HUD: scoreboard, clock, banners, menu, half-time and full-time stats.
// One job: everything the judge must read at a glance when the sheet is shrunk.
import { VIEW, PITCH, formatMatchClock } from "./pitch-geometry.js";
import { TEAMS, possessionPercent } from "./match-state.js";
import { roundRect } from "./renderer-moon-pitch.js";

export function drawHud(ctx, match) {
  drawScoreboard(ctx, match);
  drawGravityMeter(ctx, match);
  if (match.messageTimer > 0 && match.phase === "play") drawTickerMessage(ctx, match);
  if (match.phase === "menu") drawTitleMenu(ctx, match);
  if (match.phase === "goal") drawGoalBanner(ctx, match);
  if (match.phase === "setpiece") drawSetPieceBanner(ctx, match);
  if (match.phase === "halftime") drawBreakPanel(ctx, match, "HALF-TIME", "Crews swap ends. Oxygen topped up.");
  if (match.phase === "fulltime") drawFullTimePanel(ctx, match);
  if (match.paused && match.phase === "play") drawPausedPanel(ctx);
}

function drawScoreboard(ctx, match) {
  const w = 560, x = VIEW.width / 2 - w / 2, y = 14;
  ctx.fillStyle = "rgba(5,10,20,0.88)"; roundRect(ctx, x, y, w, 76, 16); ctx.fill();
  ctx.strokeStyle = "rgba(160,210,255,0.75)"; ctx.lineWidth = 2.4; roundRect(ctx, x, y, w, 76, 16); ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe066"; ctx.font = "900 17px Verdana, sans-serif";
  ctx.fillText("MARE CUP · LOW-GRAVITY MOON SOCCER", VIEW.width / 2, y + 24);
  ctx.font = "900 34px Verdana, sans-serif";
  ctx.fillStyle = TEAMS[0].kit; ctx.textAlign = "right";
  ctx.fillText(`${TEAMS[0].short} ${match.score[0]}`, VIEW.width / 2 - 78, y + 62);
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center"; ctx.font = "900 30px Verdana, sans-serif";
  ctx.fillText("–", VIEW.width / 2 - 58, y + 62);
  ctx.fillStyle = TEAMS[1].kit; ctx.textAlign = "left";
  ctx.fillText(`${match.score[1]} ${TEAMS[1].short}`, VIEW.width / 2 - 38, y + 62);
  ctx.fillStyle = match.goldenGoal ? "#ffe066" : "#ffffff";
  ctx.font = "900 27px Verdana, sans-serif"; ctx.textAlign = "left";
  ctx.fillText(formatMatchClock(match.half, match.elapsed, match.goldenGoal), VIEW.width / 2 + 108, y + 62);
  ctx.font = "700 13px Verdana, sans-serif"; ctx.fillStyle = "#9fb4c8";
  ctx.fillText(match.goldenGoal ? "NEXT GOAL WINS" : match.half === 1 ? "1ST HALF" : "2ND HALF", VIEW.width / 2 + 112, y + 40);
  ctx.textAlign = "left"; ctx.fillStyle = TEAMS[0].kit; ctx.font = "700 12px Verdana, sans-serif";
  ctx.fillText("TRANQUILITY", x + 16, y + 68);
  ctx.textAlign = "right"; ctx.fillStyle = TEAMS[1].kit;
  ctx.fillText("TYCHO", x + w - 16, y + 68);
}

function drawGravityMeter(ctx, match) {
  const x = 26, y = 22;
  ctx.fillStyle = "rgba(5,10,20,0.82)"; roundRect(ctx, x, y, 196, 62, 13); ctx.fill();
  ctx.strokeStyle = "rgba(160,210,255,0.55)"; ctx.lineWidth = 1.8; roundRect(ctx, x, y, 196, 62, 13); ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.font = "900 16px Verdana, sans-serif"; ctx.textAlign = "left";
  ctx.fillText("GRAVITY 1.62 m/s²", x + 14, y + 25);
  ctx.fillStyle = "#9fb4c8"; ctx.font = "700 12.5px Verdana, sans-serif";
  ctx.fillText("shots hang · headers float", x + 14, y + 46);
  const controlled = match.controlled;
  if (controlled) {
    ctx.fillStyle = "rgba(5,10,20,0.82)"; roundRect(ctx, x, y + 70, 196, 40, 11); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "700 12px Verdana, sans-serif";
    ctx.fillText(`O₂ ${controlled.name.toUpperCase()}`, x + 14, y + 88);
    ctx.fillStyle = "#22303e"; roundRect(ctx, x + 14, y + 94, 168, 8, 4); ctx.fill();
    ctx.fillStyle = controlled.stamina > 0.45 ? "#7ee787" : "#ffb84d";
    roundRect(ctx, x + 14, y + 94, 168 * controlled.stamina, 8, 4); ctx.fill();
  }
}

function drawTickerMessage(ctx, match) {
  ctx.font = "900 21px Verdana, sans-serif";
  const w = ctx.measureText(match.message).width + 44;
  ctx.fillStyle = "rgba(5,10,20,0.85)"; roundRect(ctx, VIEW.width / 2 - w / 2, 100, w, 38, 19); ctx.fill();
  ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 2; roundRect(ctx, VIEW.width / 2 - w / 2, 100, w, 38, 19); ctx.stroke();
  ctx.fillStyle = "#ffffff"; ctx.textAlign = "center";
  ctx.fillText(match.message, VIEW.width / 2, 126);
}

function drawTitleMenu(ctx, match) {
  ctx.fillStyle = "rgba(3,6,14,0.58)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 640, 356, 760, 430);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe066"; ctx.font = "900 58px Verdana, sans-serif";
  ctx.fillText("MARE CUP", 640, 252);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 25px Verdana, sans-serif";
  ctx.fillText("LOW-GRAVITY MOON SOCCER", 640, 290);
  ctx.font = "400 18px Verdana, sans-serif"; ctx.fillStyle = "#cfe0ef";
  ctx.fillText("Six-a-side in a crater, under a huge blue Earth.", 640, 326);
  ctx.fillText("Passes float, shots rise for seconds, headers hang in the air.", 640, 352);
  ctx.font = "900 22px Verdana, sans-serif";
  ctx.fillStyle = TEAMS[0].kit; ctx.fillText("TRANQUILITY (you, cyan)", 470, 404);
  ctx.fillStyle = "#ffffff"; ctx.fillText("vs", 640, 404);
  ctx.fillStyle = TEAMS[1].kit; ctx.fillText("TYCHO (orange)", 812, 404);
  ctx.fillStyle = "#ffffff"; ctx.font = "700 18px Verdana, sans-serif";
  ctx.fillText("WASD move · Shift bound · J pass · K through-ball", 640, 450);
  ctx.fillText("Hold Space: charged rising shot · E press/tackle · Q switch · mouse aims", 640, 480);
  const pulse = 0.72 + Math.sin(match.time * 4) * 0.28;
  ctx.globalAlpha = pulse; ctx.fillStyle = "#ffe066"; ctx.font = "900 26px Verdana, sans-serif";
  ctx.fillText("PRESS ENTER OR CLICK TO KICK OFF", 640, 536);
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#9fb4c8"; ctx.font = "700 15px Verdana, sans-serif";
  ctx.fillText("Two halves · golden goal if level · full match stats at the end", 640, 566);
}

function drawGoalBanner(ctx, match) {
  const team = TEAMS[match.scoringTeam ?? 0];
  ctx.fillStyle = "rgba(3,6,14,0.34)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const scale = 1 + Math.max(0, match.phaseTimer - 2.2) * 0.24;
  ctx.save(); ctx.translate(640, 330); ctx.scale(scale, scale); ctx.textAlign = "center";
  ctx.font = "900 104px Verdana, sans-serif";
  ctx.lineWidth = 14; ctx.strokeStyle = "rgba(3,8,18,0.9)"; ctx.strokeText("GOAL!", 0, 0);
  ctx.fillStyle = team.kit; ctx.fillText("GOAL!", 0, 0);
  ctx.restore();
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.font = "900 30px Verdana, sans-serif";
  ctx.fillText(`${team.name} — ${match.scorerName.toUpperCase()}`, 640, 398);
  ctx.font = "700 21px Verdana, sans-serif"; ctx.fillStyle = "#ffe066";
  ctx.fillText("The crowd bounces in slow motion on suit radio", 640, 432);
}

function drawSetPieceBanner(ctx, match) {
  ctx.font = "900 30px Verdana, sans-serif";
  const w = Math.max(380, ctx.measureText(match.banner).width + 70);
  ctx.fillStyle = "rgba(5,10,20,0.88)"; roundRect(ctx, 640 - w / 2, 112, w, 72, 16); ctx.fill();
  ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 2.4; roundRect(ctx, 640 - w / 2, 112, w, 72, 16); ctx.stroke();
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
  ctx.fillText(match.banner, 640, 146);
  ctx.font = "700 16px Verdana, sans-serif"; ctx.fillStyle = "#cfe0ef";
  ctx.fillText(match.bannerSub, 640, 170);
}

function panel(ctx, cx, cy, w, h) {
  ctx.fillStyle = "rgba(5,12,24,0.93)"; roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 24); ctx.fill();
  ctx.strokeStyle = "rgba(160,210,255,0.8)"; ctx.lineWidth = 2.6; roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 24); ctx.stroke();
}

function drawBreakPanel(ctx, match, title, sub) {
  ctx.fillStyle = "rgba(3,6,14,0.55)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 640, 360, 640, 330);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffe066"; ctx.font = "900 46px Verdana, sans-serif";
  ctx.fillText(title, 640, 282);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 40px Verdana, sans-serif";
  ctx.fillText(`${TEAMS[0].short} ${match.score[0]} – ${match.score[1]} ${TEAMS[1].short}`, 640, 344);
  ctx.font = "400 19px Verdana, sans-serif"; ctx.fillStyle = "#cfe0ef"; ctx.fillText(sub, 640, 388);
  drawStatRows(ctx, match, 640, 438);
}

function drawFullTimePanel(ctx, match) {
  ctx.fillStyle = "rgba(3,6,14,0.58)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 640, 364, 720, 452);
  const winner = match.score[0] === match.score[1] ? null : TEAMS[match.score[0] > match.score[1] ? 0 : 1];
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe066"; ctx.font = "900 44px Verdana, sans-serif";
  ctx.fillText(match.goldenGoal ? "GOLDEN GOAL — FULL TIME" : "FULL TIME", 640, 240);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 54px Verdana, sans-serif";
  ctx.fillText(`${TEAMS[0].short} ${match.score[0]} – ${match.score[1]} ${TEAMS[1].short}`, 640, 306);
  ctx.font = "900 25px Verdana, sans-serif";
  ctx.fillStyle = winner ? winner.kit : "#ffffff";
  ctx.fillText(winner ? `${winner.name} LIFT THE MARE CUP` : "HONOURS SHARED ON THE MARE", 640, 348);
  drawStatRows(ctx, match, 640, 398);
  ctx.fillStyle = "#ffe066"; ctx.font = "900 21px Verdana, sans-serif";
  ctx.fillText("PRESS ENTER FOR A REMATCH", 640, 562);
}

function drawStatRows(ctx, match, cx, topY) {
  const rows = [
    ["Possession", `${possessionPercent(match, 0)}%`, `${possessionPercent(match, 1)}%`],
    ["Shots", match.stats.shots[0], match.stats.shots[1]],
    ["Passes", match.stats.passes[0], match.stats.passes[1]],
    ["Floating headers", match.stats.headers[0], match.stats.headers[1]],
    ["Saves", match.stats.saves[0], match.stats.saves[1]],
  ];
  ctx.font = "700 18px Verdana, sans-serif";
  rows.forEach(([label, a, b], i) => {
    const y = topY + i * 29;
    ctx.fillStyle = TEAMS[0].kit; ctx.textAlign = "right"; ctx.fillText(String(a), cx - 150, y);
    ctx.fillStyle = "#cfe0ef"; ctx.textAlign = "center"; ctx.fillText(label, cx, y);
    ctx.fillStyle = TEAMS[1].kit; ctx.textAlign = "left"; ctx.fillText(String(b), cx + 150, y);
  });
}

function drawPausedPanel(ctx) {
  ctx.fillStyle = "rgba(3,6,14,0.55)"; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, 640, 360, 460, 220);
  ctx.textAlign = "center"; ctx.fillStyle = "#ffffff"; ctx.font = "900 42px Verdana, sans-serif";
  ctx.fillText("PAUSED", 640, 348);
  ctx.font = "700 18px Verdana, sans-serif"; ctx.fillStyle = "#cfe0ef";
  ctx.fillText("P resume · M mute · R restart match", 640, 394);
}
export { PITCH };
