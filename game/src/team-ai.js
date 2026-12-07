// Team AI: pressing traps, support runs, goalkeeper positioning and the full-stretch dive.
// One job: decide where every astronaut who is not under the player's thumb wants to be.
import { PITCH, clamp, distance, defendedGoalX } from "./pitch-geometry.js";
import { teamPlayers } from "./match-state.js";
import { playGroundPass, playThroughBall, releaseChargedShot, attemptTackle, floatingHeader } from "./player-actions.js";
import { kickBall } from "./low-gravity-ball.js";

export function moveAstronaut(player, tx, ty, dt, effort) {
  const dx = tx - player.x, dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  const staminaFactor = 0.68 + player.stamina * 0.42;
  const topSpeed = player.speed * effort * staminaFactor;
  if (d > 4) {
    const step = Math.min(d, topSpeed * dt);
    player.vx = (dx / d) * (step / dt); player.vy = (dy / d) * (step / dt);
    player.x += (dx / d) * step; player.y += (dy / d) * step;
    player.facingAngle = Math.atan2(dy, dx);
    player.hop += dt * (4.2 + effort * 3.4); // bounding gait: long strides, slow cadence
    player.hopHeight = Math.abs(Math.sin(player.hop)) * (7 + effort * 9);
  } else { player.vx *= 0.7; player.vy *= 0.7; player.hopHeight *= 0.8; }
  player.x = clamp(player.x, PITCH.left - 30, PITCH.right + 30);
  player.y = clamp(player.y, PITCH.top - 18, PITCH.bottom + 18);
  // Stamina: bounding hard in a suit burns oxygen; jogging lets the scrubbers catch up.
  if (effort > 1.08) player.stamina = clamp(player.stamina - dt * 0.085, 0.12, 1);
  else player.stamina = clamp(player.stamina + dt * (effort < 0.7 ? 0.05 : 0.022), 0, 1);
}

export function updateTeamAI(match, dt, events) {
  if (match.phase !== "play") { driftToCelebration(match, dt); return; }
  for (const team of [0, 1]) {
    const squad = teamPlayers(match, team);
    const weHaveBall = match.owner && match.owner.team === team;
    const pressers = pickPressingPair(match, team);
    for (const p of squad) {
      p.tackleCooldown = Math.max(0, p.tackleCooldown - dt);
      p.stun = Math.max(0, p.stun - dt);
      p.kickAnim = Math.max(0, p.kickAnim - dt);
      if (p === match.controlled && team === 0) continue;
      if (p.stun > 0) { p.vx *= 0.8; p.vy *= 0.8; continue; }
      if (p.role === "GK") { updateGoalkeeper(match, p, dt, events); continue; }
      if (p === match.owner) { driveWithBall(match, p, dt, events); continue; }
      const target = supportRunTarget(match, p, weHaveBall, pressers);
      const effort = pressers.includes(p) ? 1.22 : weHaveBall ? 0.92 : 0.82;
      moveAstronaut(p, target.x, target.y, dt, effort);
      if (pressers.includes(p) && match.owner && distance(p, match.owner) < 46 && Math.random() < dt * 2.6)
        attemptTackle(match, p, events);
      maybeFloatingHeader(match, p, events);
    }
  }
}

function pickPressingPair(match, team) {
  // Pressing: the nearest astronaut jumps to the carrier, the second cuts the return pass.
  if (!match.owner || match.owner.team === team) return [];
  const outfield = teamPlayers(match, team).filter(p => p.role !== "GK");
  return outfield.sort((a, b) => distance(a, match.owner) - distance(b, match.owner)).slice(0, 2);
}

function supportRunTarget(match, p, weHaveBall, pressers) {
  const dir = match.attackDir[p.team];
  const ball = match.ball;
  if (pressers[0] === p && match.owner) return { x: match.owner.x, y: match.owner.y };
  if (pressers[1] === p && match.owner)
    return { x: match.owner.x - dir * 74, y: match.owner.y + (p.y < match.owner.y ? -58 : 58) };
  const shiftX = (ball.x - PITCH.cx) * (weHaveBall ? 0.34 : 0.22);
  const shiftY = (ball.y - PITCH.cy) * 0.18;
  const stretch = weHaveBall ? dir * 46 : -dir * 30; // push up in possession, drop off without it
  return { x: clamp(p.homeX + shiftX + stretch, PITCH.left + 26, PITCH.right - 26),
           y: clamp(p.homeY + shiftY, PITCH.top + 26, PITCH.bottom - 26) };
}

function driveWithBall(match, carrier, dt, events) {
  const dir = match.attackDir[carrier.team];
  const goalX = dir > 0 ? PITCH.right : PITCH.left;
  const distToGoal = Math.abs(goalX - carrier.x);
  carrier.decideTimer = (carrier.decideTimer || 0) - dt;
  const nearestFoe = Math.min(...match.players.filter(o => o.team !== carrier.team).map(o => distance(carrier, o)));
  if (carrier.decideTimer <= 0) {
    carrier.decideTimer = 0.55 + Math.random() * 0.5;
    const aim = Math.atan2(PITCH.cy - carrier.y, goalX - carrier.x);
    if (distToGoal < 300 && Math.random() < 0.72) {
      releaseChargedShot(match, carrier, PITCH.cy + (Math.random() - 0.5) * 96, 0.35 + Math.random() * 0.5, events);
      return;
    }
    if (nearestFoe < 92 && Math.random() < 0.78) {
      if (Math.random() < 0.34) playThroughBall(match, carrier, aim, events);
      else playGroundPass(match, carrier, aim + (Math.random() - 0.5) * 0.9, events);
      return;
    }
  }
  const weave = Math.sin(match.time * 1.7 + carrier.index * 2.1) * 64;
  moveAstronaut(carrier, goalX, clamp(PITCH.cy + weave, PITCH.top + 40, PITCH.bottom - 40), dt, 1.04);
}

export function updateGoalkeeper(match, keeper, dt, events) {
  const dir = match.attackDir[keeper.team];
  const lineX = defendedGoalX(dir) + dir * 34;
  keeper.dive = Math.max(0, keeper.dive - dt);
  if (match.owner === keeper) {
    keeper.holdTimer = (keeper.holdTimer ?? 1) - dt;
    moveAstronaut(keeper, lineX + dir * 26, PITCH.cy, dt, 0.55);
    if (keeper.holdTimer <= 0) launchGoalkeeperDistribution(match, keeper, events);
    return;
  }
  const ballComing = Math.sign(match.ball.vx) === -dir && Math.abs(match.ball.x - lineX) < 330 && match.ball.loose;
  const targetY = clamp(PITCH.cy + (match.ball.y - PITCH.cy) * 0.62, PITCH.cy - 66, PITCH.cy + 66);
  if (ballComing && match.ball.shot) {
    // Read the arc early and launch sideways: in this gravity the dive itself floats.
    keeper.dive = 0.65; keeper.diveDirY = Math.sign(match.ball.y - keeper.y) || 1;
    moveAstronaut(keeper, lineX, match.ball.y + match.ball.vy * 0.22, dt, 1.85);
    keeper.hopHeight = 20;
  } else {
    moveAstronaut(keeper, lineX + (Math.abs(match.ball.x - lineX) < 260 ? dir * 22 : 0), targetY, dt, 0.95);
  }
}

function launchGoalkeeperDistribution(match, keeper, events) {
  const dir = match.attackDir[keeper.team];
  const mates = teamPlayers(match, keeper.team).filter(p => p.role === "LW" || p.role === "ST");
  const target = mates[Math.floor(Math.random() * mates.length)];
  const tx = target.x + dir * 40, ty = target.y;
  kickBall(match.ball, Math.atan2(ty - keeper.y, tx - keeper.x), 520, 150, keeper);
  match.owner = null; match.lastTouchTeam = keeper.team; match.intendedReceiver = target;
  keeper.holdTimer = 1;
  match.message = "LAUNCHED INTO THE BLACK SKY"; match.messageTimer = 0.9;
  events.push({ type: "kick", power: 0.7 });
}

function maybeFloatingHeader(match, p, events) {
  const b = match.ball;
  if (match.owner || b.z < 26 || b.z > 62 || distance(p, b) > 34) return;
  if (Math.random() < 0.5) floatingHeader(match, p, events);
}

function driftToCelebration(match, dt) {
  for (const p of match.players) {
    p.celebrate = Math.max(0, p.celebrate - dt);
    if (match.phase === "goal" && p.team === match.scoringTeam) {
      p.hop += dt * 6; p.hopHeight = Math.abs(Math.sin(p.hop)) * 24; // slow-motion bouncing
    } else moveAstronaut(p, p.homeX, p.homeY, dt, 0.45);
  }
}
