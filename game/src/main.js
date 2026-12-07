// Mare Cup — low-gravity moon soccer. Boot, game loop, phases and set pieces.
// One job: glue the modules together and keep the match moving.
import { PITCH, clamp, distance } from "./pitch-geometry.js";
import { createMatch, resetKickoff, swapEndsForSecondHalf, advanceMatchClock, TEAMS } from "./match-state.js";
import { stepBallInLowGravity, stepRegolithDust, spawnRegolithDust } from "./low-gravity-ball.js";
import { playGroundPass, playThroughBall, releaseChargedShot, floatingHeader, attemptTackle, tryCollectLooseBall } from "./player-actions.js";
import { updateTeamAI, moveAstronaut } from "./team-ai.js";
import { createInput, movementVector, sprintHeld, consumePress, endInputFrame, aimAngleFrom } from "./input-controls.js";
import { drawMoonScene } from "./renderer-moon-pitch.js";
import { drawPlayersAndBall } from "./renderer-astronauts.js";
import { drawHud } from "./hud-scoreboard.js";
import { unlockAudio, toggleMute, playKickSound, playBounceSound, playPostClang, playWhistle,
         playCrowdRoar, playSaveGasp, playTackleThud, exciteCrowd, calmCrowd } from "./crowd-and-audio.js";

const canvas = document.getElementById("mare-cup-canvas");
const ctx = canvas.getContext("2d");
const input = createInput(canvas);
const match = createMatch();
const shotScene = new URLSearchParams(location.search).get("shot");
if (shotScene) stageScreenshotScene(match, shotScene);

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!shotScene) updateMatch(dt);
  else match.time += dt * 0.25;
  renderMatch();
  endInputFrame(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function updateMatch(dt) {
  match.time += dt;
  match.messageTimer = Math.max(0, match.messageTimer - dt);
  match.shake = Math.max(0, match.shake - dt * 1.6);
  calmCrowd(match, dt);
  handleGlobalKeys();
  if (match.paused) return;
  const events = [];
  if (match.phase === "play") {
    updateControlledAstronaut(dt, events);
    updateTeamAI(match, dt, events);
    stepBallInLowGravity(match, dt, events);
    tryCollectLooseBall(match, events);
    keepControlledFresh();
    const clockEvent = advanceMatchClock(match, dt);
    if (clockEvent === "halftime") enterPhase("halftime", 4.2, "HALF-TIME", "");
    if (clockEvent === "fulltime") enterPhase("fulltime", 999, "FULL TIME", "");
    if (clockEvent === "golden") { match.message = "GOLDEN GOAL — NEXT GOAL WINS"; match.messageTimer = 2.4; playWhistle(1); }
  } else if (match.phase === "goal" || match.phase === "setpiece" || match.phase === "halftime") {
    updateTeamAI(match, dt, events);
    stepBallInLowGravity(match, dt, events);
    match.phaseTimer -= dt;
    if (match.phaseTimer <= 0) finishPhase();
  } else {
    updateTeamAI(match, dt, events);
  }
  stepRegolithDust(match, dt);
  handleEvents(events);
}

function handleGlobalKeys() {
  if (consumePress(input, "m")) toggleMute();
  if (consumePress(input, "p", "escape") && match.phase === "play") match.paused = !match.paused;
  if (consumePress(input, "r") && match.phase !== "menu") restartMatch();
  if ((consumePress(input, "enter") || input.clicked) && (match.phase === "menu" || match.phase === "fulltime")) {
    unlockAudio();
    if (match.phase === "fulltime") restartMatch();
    else { match.phase = "play"; playWhistle(1); match.message = "KICK-OFF ON THE MARE"; match.messageTimer = 1.6; }
  }
  if (input.clicked) unlockAudio();
}

function restartMatch() {
  const fresh = createMatch();
  Object.assign(match, fresh);
  match.phase = "play"; match.paused = false;
  playWhistle(1);
}

function updateControlledAstronaut(dt, events) {
  const me = match.controlled;
  if (!me) return;
  me.tackleCooldown = Math.max(0, me.tackleCooldown - dt);
  me.stun = Math.max(0, me.stun - dt);
  me.kickAnim = Math.max(0, me.kickAnim - dt);
  const move = movementVector(input);
  const effort = sprintHeld(input) && me.stamina > 0.16 ? 1.38 : 1.0;
  if ((move.x || move.y) && me.stun <= 0)
    moveAstronaut(me, me.x + move.x * 300, me.y + move.y * 300, dt, effort);
  else { me.vx *= 0.82; me.vy *= 0.82; me.hopHeight *= 0.85; me.stamina = clamp(me.stamina + dt * 0.045, 0, 1); }
  if (consumePress(input, "q")) switchControlledAstronaut();
  const iHaveBall = match.owner === me;
  if (iHaveBall && consumePress(input, "j", "z")) {
    playGroundPass(match, me, aimAngleFrom(input, me), events);
    if (match.intendedReceiver) match.controlled = match.intendedReceiver;
  } else if (iHaveBall && consumePress(input, "k", "x")) {
    playThroughBall(match, me, aimAngleFrom(input, me), events);
    if (match.intendedReceiver) match.controlled = match.intendedReceiver;
  } else if (iHaveBall && input.clicked) {
    playGroundPass(match, me, aimAngleFrom(input, me), events);
    if (match.intendedReceiver) match.controlled = match.intendedReceiver;
  }
  // Charged shot: hold to charge, release to let it rise. A hanging ball gets headed instead.
  if (input.shotHeld && iHaveBall) { match.charging = true; match.charge = clamp(match.charge + dt * 0.85, 0, 1); }
  if (input.shotReleased && match.charging) {
    if (match.owner === me) releaseChargedShot(match, me, input.mouseY, match.charge, events);
    match.charging = false; match.charge = 0;
  }
  if (consumePress(input, " ") && !iHaveBall && match.ball.z > 24 && distance(me, match.ball) < 44)
    floatingHeader(match, me, events);
  if (consumePress(input, "e", "c") && !iHaveBall) {
    if (match.owner && match.owner.team !== 0) attemptTackle(match, me, events);
    else { // press: bound straight at the carrier
      const carrier = match.owner;
      if (carrier) moveAstronaut(me, carrier.x, carrier.y, dt * 3, 1.3);
    }
  }
}

function switchControlledAstronaut() {
  const candidates = match.players.filter(p => p.team === 0 && p.role !== "GK" && p !== match.controlled);
  candidates.sort((a, b) => distance(a, match.ball) - distance(b, match.ball));
  if (candidates[0]) match.controlled = candidates[0];
}
function keepControlledFresh() {
  if (match.owner && match.owner.team === 0 && match.owner.role !== "GK") match.controlled = match.owner;
  else if (!match.controlled || match.controlled.role === "GK") switchControlledAstronaut();
}

function enterPhase(phase, seconds, banner, bannerSub) {
  match.phase = phase; match.phaseTimer = seconds;
  match.banner = banner; match.bannerSub = bannerSub;
  match.charging = false; match.charge = 0;
}
function finishPhase() {
  if (match.phase === "goal") {
    if (match.goldenGoal) { enterPhase("fulltime", 999, "FULL TIME", ""); playWhistle(3); return; }
    resetKickoff(match, 1 - match.scoringTeam);
    match.phase = "play"; playWhistle(1);
  } else if (match.phase === "halftime") {
    swapEndsForSecondHalf(match);
    match.phase = "play"; playWhistle(1);
    match.message = "SECOND HALF — CREWS SWAP ENDS"; match.messageTimer = 1.8;
  } else if (match.phase === "setpiece") {
    match.phase = "play"; playWhistle(1);
  }
}

function handleEvents(events) {
  for (const event of events) {
    if (event.type === "kick") playKickSound(event.power || 0.5);
    else if (event.type === "bounce") playBounceSound();
    else if (event.type === "post") { playPostClang(); match.message = "OFF THE POST — IT RINGS IN THE VACUUM"; match.messageTimer = 1.4; exciteCrowd(match, 0.4); }
    else if (event.type === "save") { playSaveGasp(); exciteCrowd(match, 0.3); }
    else if (event.type === "tackle" || event.type === "tackle-missed") playTackleThud();
    else if (event.type === "goal") celebrateGoal(event.team);
    else if (event.type === "corner") placeSetPiece(event.team, "corner", event.sideX, event.sideY);
    else if (event.type === "goalkick") placeSetPiece(event.team, "goalkick");
    else if (event.type === "throwin") placeSetPiece(event.team, "throwin", event.x, event.y);
    else if (event.type === "foul") placeSetPiece(event.team, "freekick", event.x, event.y);
  }
}

function celebrateGoal(team) {
  match.score[team]++;
  match.scoringTeam = team;
  match.scorerName = match.ball.lastKicker ? match.ball.lastKicker.name : TEAMS[team].name;
  for (const p of match.players) if (p.team === team) p.celebrate = 2.6;
  exciteCrowd(match, 0.85);
  match.shake = 0.7;
  spawnRegolithDust(match, match.ball.x, match.ball.y, 42, 110);
  playCrowdRoar(true); playWhistle(1);
  enterPhase("goal", 2.9, "GOAL", "");
}

function placeSetPiece(team, kind, x, y) {
  const dir = match.attackDir[team];
  const taker = match.players.filter(p => p.team === team && p.role !== "GK")
    .sort((a, b) => distance(a, { x: x ?? PITCH.cx, y: y ?? PITCH.cy }) - distance(b, { x: x ?? PITCH.cx, y: y ?? PITCH.cy }))[0];
  const keeper = match.players.find(p => p.team === team && p.role === "GK");
  let bx, by, title, sub;
  if (kind === "corner") {
    bx = dir > 0 ? PITCH.right - 18 : PITCH.left + 18;
    by = (y ?? PITCH.cy) < PITCH.cy ? PITCH.top + 18 : PITCH.bottom - 18;
    title = `CORNER — ${TEAMS[team].name}`; sub = "Swing it in high: it will hang over the six-yard box";
  } else if (kind === "goalkick") {
    bx = dir > 0 ? PITCH.left + 66 : PITCH.right - 66; by = PITCH.cy;
    title = `GOAL KICK — ${TEAMS[team].name}`; sub = "The keeper launches it toward Earth";
    match.owner = keeper; keeper.holdTimer = 0.4;
  } else if (kind === "freekick") {
    bx = clamp(x, PITCH.left + 30, PITCH.right - 30); by = clamp(y, PITCH.top + 30, PITCH.bottom - 30);
    title = `FREE KICK — ${TEAMS[team].name}`; sub = "A late challenge in a pressure suit";
  } else {
    bx = clamp(x, PITCH.left + 26, PITCH.right - 26);
    by = (y ?? PITCH.cy) < PITCH.cy ? PITCH.top + 16 : PITCH.bottom - 16;
    title = `THROW-IN — ${TEAMS[team].name}`; sub = "Two hands, one long float back into play";
  }
  if (kind !== "goalkick") { taker.x = bx - dir * 24; taker.y = by; match.owner = taker; }
  match.ball.x = bx; match.ball.y = by; match.ball.z = 0;
  match.ball.vx = match.ball.vy = match.ball.vz = 0; match.ball.shot = false;
  match.lastTouchTeam = team;
  if (team === 0 && match.owner.role !== "GK") match.controlled = match.owner;
  playWhistle(1);
  enterPhase("setpiece", 1.35, title, sub);
}

function renderMatch() {
  ctx.save();
  if (match.shake > 0.02) {
    const s = match.shake * 7;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawMoonScene(ctx, match);
  drawPlayersAndBall(ctx, match, input);
  ctx.restore();
  drawHud(ctx, match);
}

// Staged scenes for the entry screenshots: real renders of this same game code,
// posed at the moments that show the match best (cover, rising shot, goal, full time).
function stageScreenshotScene(m, scene) {
  m.phase = "play"; m.half = 2; m.elapsed = 40.9; m.score = [2, 1];
  m.crowdExcitement = 0.85; m.time = 12.4;
  m.stats = { shots: [9, 7], passes: [64, 51], possession: [58, 42], saves: [3, 4], headers: [2, 1] };
  const place = (team, role, x, y, hop = 10) => {
    const p = m.players.find(q => q.team === team && q.role === role);
    p.x = x; p.y = y; p.hopHeight = hop; p.facingAngle = team === 0 ? 0.2 : Math.PI - 0.2;
    return p;
  };
  // Second half: Tranquility attack left-to-right in the staged scenes for readability.
  m.attackDir = [1, -1];
  place(0, "GK", 156, 408, 2); place(0, "LB", 330, 262, 14); place(0, "RB", 352, 548, 6);
  place(0, "CM", 520, 420, 16); place(0, "LW", 700, 252, 20); place(0, "ST", 872, 452, 12);
  place(1, "GK", 1124, 408, 2); place(1, "LB", 952, 286, 8); place(1, "RB", 940, 536, 16);
  place(1, "CM", 764, 402, 10); place(1, "LW", 596, 560, 18); place(1, "ST", 428, 330, 8);
  m.controlled = m.players.find(p => p.team === 0 && p.role === "CM");
  if (scene === "1") {
    m.owner = null;
    m.ball = { x: 646, y: 338, z: 58, vx: 330, vy: -40, vz: 30, loose: true, shot: false, lastKicker: m.controlled };
    m.message = "THROUGH-BALL INTO ORBIT"; m.messageTimer = 99;
    for (let i = 0; i < 16; i++) m.trail.push({ x: 646 - i * 17, y: 338 + i * 2.4, z: 58 - Math.abs(i - 5) * 4.4, life: 0.55 - i * 0.026 });
    spawnRegolithDust(m, 520, 436, 16, 60);
  } else if (scene === "2") {
    m.elapsed = 58; m.owner = null;
    const shooter = place(0, "ST", 900, 470, 18); shooter.kickAnim = 0.3;
    const keeper = place(1, "GK", 1108, 356, 22); keeper.dive = 0.6; keeper.diveDirY = -1;
    m.ball = { x: 1036, y: 398, z: 44, vx: 640, vy: -90, vz: 60, loose: true, shot: true, lastKicker: shooter };
    m.message = "CHARGED SHOT — STILL RISING"; m.messageTimer = 99;
    for (let i = 0; i < 14; i++) m.trail.push({ x: 1036 - i * 15, y: 398 + i * 5.4, z: 44 - i * 3.1, life: 0.55 - i * 0.03 });
    spawnRegolithDust(m, 900, 486, 20, 70);
  } else if (scene === "3") {
    m.score = [3, 1]; m.scoringTeam = 0; m.scorerName = "Petrov";
    m.crowdExcitement = 1;
    place(0, "ST", 1064, 470, 26); place(0, "LW", 980, 330, 22); place(0, "CM", 860, 470, 18);
    place(1, "GK", 1128, 452, 4);
    m.owner = null;
    m.ball = { x: 1188, y: 438, z: 18, vx: 120, vy: 20, vz: 0, loose: true, shot: true, lastKicker: null };
    spawnRegolithDust(m, 1162, 450, 36, 100);
    enterPhase("goal", 2.9, "GOAL", "");
    m.phaseTimer = 2.9;
  } else if (scene === "4") {
    m.score = [3, 2]; m.elapsed = 100;
    m.stats = { shots: [13, 11], passes: [96, 84], possession: [54, 46], saves: [5, 6], headers: [3, 2] };
    m.owner = m.players.find(p => p.team === 0 && p.role === "ST");
    m.ball.x = m.owner.x + 22; m.ball.y = m.owner.y + 8; m.ball.z = 2;
    enterPhase("fulltime", 999, "FULL TIME", "");
  }
}
