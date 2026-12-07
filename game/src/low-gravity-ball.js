// Low-gravity ball physics: long slow arcs, high bounces, dust on landing.
// One job: move the ball through the thin lunar air and report what it hit.
import { PITCH, GOAL, MOON_GRAVITY, goalMouthY } from "./pitch-geometry.js";

export function kickBall(ball, angle, power, loft, kicker) {
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.vz = loft;
  ball.loose = true;
  ball.lastKicker = kicker || null;
  ball.spin = power * 0.02;
}

export function stepBallInLowGravity(match, dt, events) {
  const b = match.ball;
  if (match.owner) { dribbleBallAtFeet(match, dt); return; }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z += b.vz * dt; b.vz -= MOON_GRAVITY * dt;
  if (b.z <= 0) {
    b.z = 0;
    if (b.vz < -55) { // a real bounce: regolith dust puffs up and hangs there
      b.vz = -b.vz * 0.62;
      b.vx *= 0.88; b.vy *= 0.88;
      spawnRegolithDust(match, b.x, b.y, 7);
      events.push({ type: "bounce", power: Math.abs(b.vz) });
    } else b.vz = 0;
  }
  const drag = b.z > 2 ? 0.12 : 0.55; // almost no air up there; dust slows a rolling ball
  const slow = Math.max(0, 1 - drag * dt);
  b.vx *= slow; b.vy *= slow;
  match.trail.push({ x: b.x, y: b.y, z: b.z, life: 0.55 });
  if (match.trail.length > 42) match.trail.shift();
  bounceOffGoalPosts(match, events);
  checkGoalLineAndTouchline(match, events);
}

function dribbleBallAtFeet(match, dt) {
  const o = match.owner, b = match.ball;
  const lead = 20 + Math.hypot(o.vx, o.vy) * 0.05;
  const tx = o.x + Math.cos(o.facingAngle ?? 0) * lead;
  const ty = o.y + Math.sin(o.facingAngle ?? 0) * lead;
  b.x += (tx - b.x) * Math.min(1, dt * 14);
  b.y += (ty - b.y) * Math.min(1, dt * 14);
  b.z = Math.max(0, Math.sin(match.time * 7) * 3); // it bobbles in the weak gravity
  b.vx = o.vx; b.vy = o.vy; b.vz = 0; b.loose = false; b.shot = false;
}

function bounceOffGoalPosts(match, events) {
  const b = match.ball;
  for (const gx of [PITCH.left, PITCH.right]) {
    for (const gy of [GOAL.mouthTop, GOAL.mouthBottom]) {
      const d = Math.hypot(b.x - gx, b.y - gy);
      if (d < 13 && b.z < 46) {
        const nx = (b.x - gx) / (d || 1), ny = (b.y - gy) / (d || 1);
        const dot = b.vx * nx + b.vy * ny;
        b.vx = (b.vx - 2 * dot * nx) * 0.72;
        b.vy = (b.vy - 2 * dot * ny) * 0.72;
        b.x = gx + nx * 14; b.y = gy + ny * 14;
        events.push({ type: "post" });
        match.shake = Math.max(match.shake, 0.35);
      }
    }
  }
}

function checkGoalLineAndTouchline(match, events) {
  const b = match.ball;
  if (match.phase !== "play") return;
  if (b.x < PITCH.left - 6 || b.x > PITCH.right + 6) {
    const defendingTeam = b.x < PITCH.left ? (match.attackDir[0] > 0 ? 0 : 1) : (match.attackDir[0] > 0 ? 1 : 0);
    if (goalMouthY(b.y) && b.z < 64) events.push({ type: "goal", team: 1 - defendingTeam });
    else if (match.lastTouchTeam === defendingTeam) events.push({ type: "corner", team: 1 - defendingTeam, sideX: b.x, sideY: b.y });
    else events.push({ type: "goalkick", team: defendingTeam });
    return;
  }
  if (b.y < PITCH.top - 6 || b.y > PITCH.bottom + 6)
    events.push({ type: "throwin", team: 1 - match.lastTouchTeam, x: b.x, y: b.y });
}

export function spawnRegolithDust(match, x, y, count, spread = 46) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, s = 12 + Math.random() * spread;
    match.dust.push({ x, y, z: Math.random() * 6, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.5,
                      vz: 22 + Math.random() * 48, life: 0.9 + Math.random() * 0.9, size: 2 + Math.random() * 4 });
  }
  if (match.dust.length > 260) match.dust.splice(0, match.dust.length - 260);
}

export function stepRegolithDust(match, dt) {
  for (const d of match.dust) {
    d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
    d.vz -= MOON_GRAVITY * 0.55 * dt; // dust falls slower than the ball, like the Apollo footage
    if (d.z < 0) { d.z = 0; d.vz = 0; }
    d.life -= dt;
  }
  match.dust = match.dust.filter(d => d.life > 0);
  for (const t of match.trail) t.life -= dt;
  match.trail = match.trail.filter(t => t.life > 0);
}
export function ballSpeed(ball) { return Math.hypot(ball.vx, ball.vy); }
