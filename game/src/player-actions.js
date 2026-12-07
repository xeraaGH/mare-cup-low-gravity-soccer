// Player actions: ground pass, through-ball, charged rising shot, floating header,
// press-and-tackle. One job: turn an intention into a kick or a challenge.
import { PITCH, clamp, distance, attackedGoalX } from "./pitch-geometry.js";
import { kickBall, spawnRegolithDust, ballSpeed } from "./low-gravity-ball.js";
import { teamPlayers } from "./match-state.js";

export function bestPassTarget(match, passer, aimAngle, through) {
  const dir = match.attackDir[passer.team];
  let best = null, bestScore = -1e9;
  for (const mate of teamPlayers(match, passer.team)) {
    if (mate === passer || mate.role === "GK") continue;
    const toMate = Math.atan2(mate.y - passer.y, mate.x - passer.x);
    let angleGap = Math.abs(toMate - aimAngle);
    if (angleGap > Math.PI) angleGap = Math.PI * 2 - angleGap;
    const forward = (mate.x - passer.x) * dir;
    const openness = nearestOpponentDistance(match, mate);
    const score = -angleGap * 260 + forward * (through ? 0.85 : 0.3) + openness * 0.8 - distance(passer, mate) * 0.22;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}
function nearestOpponentDistance(match, player) {
  let d = 1e9;
  for (const o of match.players) if (o.team !== player.team) d = Math.min(d, distance(player, o));
  return d;
}

export function playGroundPass(match, passer, aimAngle, events) {
  const mate = bestPassTarget(match, passer, aimAngle, false);
  if (!mate) return false;
  const lead = 0.32;
  const tx = mate.x + mate.vx * lead, ty = mate.y + mate.vy * lead;
  const dist = Math.hypot(tx - passer.x, ty - passer.y);
  kickBall(match.ball, Math.atan2(ty - passer.y, tx - passer.x), clamp(240 + dist * 1.15, 260, 560), dist > 300 ? 68 : 18, passer);
  releaseBall(match, passer, mate);
  match.stats.passes[passer.team]++;
  events.push({ type: "kick", power: 0.4 });
  return true;
}

export function playThroughBall(match, passer, aimAngle, events) {
  const mate = bestPassTarget(match, passer, aimAngle, true);
  if (!mate) return false;
  const dir = match.attackDir[passer.team];
  // The ball is lofted into the space ahead: in low gravity it floats, and the runner bounds onto it.
  const tx = clamp(mate.x + dir * 128, PITCH.left + 24, PITCH.right - 24);
  const ty = clamp(mate.y + (mate.y < PITCH.cy ? -34 : 34), PITCH.top + 24, PITCH.bottom - 24);
  const dist = Math.hypot(tx - passer.x, ty - passer.y);
  kickBall(match.ball, Math.atan2(ty - passer.y, tx - passer.x), clamp(300 + dist * 0.95, 330, 600), 92, passer);
  releaseBall(match, passer, mate);
  match.stats.passes[passer.team]++;
  match.message = "THROUGH-BALL INTO ORBIT"; match.messageTimer = 1.1;
  events.push({ type: "kick", power: 0.65 });
  return true;
}

export function releaseChargedShot(match, shooter, aimY, charge, events) {
  const dir = match.attackDir[shooter.team];
  const gx = attackedGoalX(dir) + dir * 10;
  const ty = clamp(aimY, PITCH.cy - 58, PITCH.cy + 58);
  const dist = Math.hypot(gx - shooter.x, ty - shooter.y);
  // A charged shot rises and keeps rising: too much charge sails over the bar into the crater wall.
  const power = 430 + charge * 520;
  const loft = 38 + charge * 104 - Math.max(0, dist - 380) * 0.04;
  kickBall(match.ball, Math.atan2(ty - shooter.y, gx - shooter.x), power, Math.max(24, loft), shooter);
  match.ball.shot = true;
  releaseBall(match, shooter, null);
  match.stats.shots[shooter.team]++;
  shooter.kickAnim = 0.35;
  spawnRegolithDust(match, shooter.x, shooter.y, 10, 60);
  events.push({ type: "kick", power: 0.6 + charge * 0.6 });
  return true;
}

export function floatingHeader(match, player, events) {
  // Meet a hanging ball at helmet height and nod it goalward while still airborne.
  const dir = match.attackDir[player.team];
  const gx = attackedGoalX(dir);
  const ty = PITCH.cy + (player.y < PITCH.cy ? 34 : -34);
  kickBall(match.ball, Math.atan2(ty - player.y, gx - player.x), 390, 58, player);
  match.ball.shot = true; match.ball.z = Math.max(match.ball.z, 30);
  match.owner = null; match.lastTouchTeam = player.team;
  player.hopHeight = 26; match.stats.headers[player.team]++; match.stats.shots[player.team]++;
  match.message = `FLOATING HEADER — ${player.name.toUpperCase()}`; match.messageTimer = 1.2;
  events.push({ type: "kick", power: 0.55 });
  return true;
}

export function attemptTackle(match, tackler, events) {
  if (tackler.tackleCooldown > 0 || !match.owner || match.owner.team === tackler.team) return false;
  tackler.tackleCooldown = 0.85;
  const carrier = match.owner;
  const d = distance(tackler, carrier);
  tackler.kickAnim = 0.3;
  if (d > 52) { tackler.stun = Math.max(tackler.stun, 0.28); return false; }
  const fromBehind = (carrier.x - tackler.x) * match.attackDir[carrier.team] > 14;
  const cleanChance = fromBehind ? 0.34 : 0.78;
  if (Math.random() < cleanChance) {
    match.owner = tackler; match.lastTouchTeam = tackler.team;
    carrier.stun = 0.45;
    spawnRegolithDust(match, carrier.x, carrier.y, 12, 54);
    match.message = `WON IT — ${tackler.name.toUpperCase()}`; match.messageTimer = 0.9;
    events.push({ type: "tackle" });
  } else if (fromBehind) {
    events.push({ type: "foul", team: 1 - tackler.team, x: carrier.x, y: carrier.y });
  } else {
    tackler.stun = 0.5; events.push({ type: "tackle-missed" });
  }
  return true;
}

function releaseBall(match, passer, intendedReceiver) {
  match.owner = null;
  match.lastTouchTeam = passer.team;
  match.intendedReceiver = intendedReceiver;
  passer.kickAnim = 0.32;
  spawnRegolithDust(match, passer.x, passer.y, 5, 34);
}

export function tryCollectLooseBall(match, events) {
  const b = match.ball;
  if (match.owner || match.phase !== "play") return;
  let nearest = null, nearestD = 1e9;
  for (const p of match.players) {
    if (p.stun > 0) continue;
    const reach = p.role === "GK" ? 34 : 27;
    const d = distance(p, b);
    const heightOk = b.z < (p.role === "GK" ? 58 : 34);
    if (heightOk && d < reach && d < nearestD) { nearest = p; nearestD = d; }
  }
  if (!nearest) return;
  const speed = ballSpeed(b);
  if (b.shot && nearest.role === "GK") { goalkeeperSave(match, nearest, events); return; }
  if (speed > 430 && nearest.role !== "GK" && Math.random() < 0.55) {
    // Too hot to control in a pressure suit: it ricochets off the shin pad.
    b.vx *= -0.34; b.vy += (Math.random() - 0.5) * 190; b.vz = 74; b.shot = false;
    match.lastTouchTeam = nearest.team;
    events.push({ type: "ricochet" });
    return;
  }
  match.owner = nearest; match.lastTouchTeam = nearest.team;
  b.shot = false; b.z = 0;
  if (nearest.team === 0 && nearest.role !== "GK") match.controlled = nearest;
  events.push({ type: "collect", player: nearest });
}

export function goalkeeperSave(match, keeper, events) {
  const b = match.ball;
  keeper.dive = 0.65; keeper.diveDirY = Math.sign(b.y - keeper.y) || 1;
  match.stats.saves[keeper.team]++;
  match.crowdExcitement = Math.min(1, match.crowdExcitement + 0.35);
  if (ballSpeed(b) < 560 && Math.random() < 0.72) {
    match.owner = keeper; match.lastTouchTeam = keeper.team; b.shot = false; b.z = 0;
    match.message = `HELD BY ${keeper.name.toUpperCase()}`; match.messageTimer = 1.1;
    keeper.holdTimer = 1.15; // then the keeper launches it back into play (see team-ai)
  } else {
    const away = match.attackDir[keeper.team];
    b.vx = away * (250 + Math.random() * 130);
    b.vy = keeper.diveDirY * (190 + Math.random() * 150);
    b.vz = 118; b.shot = false; match.lastTouchTeam = keeper.team;
    match.message = `TIPPED AWAY — ${keeper.name.toUpperCase()}`; match.messageTimer = 1.1;
  }
  spawnRegolithDust(match, keeper.x, keeper.y, 14, 58);
  events.push({ type: "save" });
}
