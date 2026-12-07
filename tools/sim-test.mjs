// Headless checks: run the pure simulation modules without a browser and
// assert the match can actually be played to a finish.
import { createMatch, advanceMatchClock, swapEndsForSecondHalf } from "../game/src/match-state.js";
import { stepBallInLowGravity, kickBall, ballSpeed } from "../game/src/low-gravity-ball.js";
import { updateTeamAI } from "../game/src/team-ai.js";
import { tryCollectLooseBall, releaseChargedShot } from "../game/src/player-actions.js";
import { formatMatchClock, PITCH } from "../game/src/pitch-geometry.js";

let failures = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " — " + detail : ""}`);
  if (!ok) failures++;
}

// A charged shot must rise, hang, and come down far later than on Earth.
{
  const m = createMatch(); m.phase = "play";
  const striker = m.players.find(p => p.team === 0 && p.role === "ST");
  striker.x = 820; striker.y = PITCH.cy; m.owner = striker;
  const events = [];
  releaseChargedShot(m, striker, PITCH.cy - 30, 0.62, events);
  let peak = 0, airtime = 0;
  for (let t = 0; t < 4 && m.ball.x < PITCH.right + 40; t += 1 / 60) {
    stepBallInLowGravity(m, 1 / 60, events);
    peak = Math.max(peak, m.ball.z);
    if (m.ball.z > 2) airtime += 1 / 60;
  }
  check("charged shot rises high", peak > 30, `peak z=${peak.toFixed(0)}px`);
  check("charged shot hangs in low gravity", airtime > 0.45, `airtime=${airtime.toFixed(2)}s`);
  check("shot reaches the goal area", events.some(e => e.type === "goal") || m.ball.x > PITCH.right - 60,
        `ball x=${m.ball.x.toFixed(0)} events=${events.map(e => e.type).join(",")}`);
}

// Full AI-vs-AI match: both crews must pass, shoot, press and finish two halves.
{
  const m = createMatch(); m.phase = "play"; m.controlled = null;
  let goals = 0, setpieces = 0;
  const dt = 1 / 30;
  for (let half = 1; half <= 2; half++) {
    for (let t = 0; t < 100; t += dt) {
      const events = [];
      updateTeamAI(m, dt, events);
      stepBallInLowGravity(m, dt, events);
      tryCollectLooseBall(m, events);
      for (const e of events) {
        if (e.type === "goal") { goals++; m.score[e.team]++; const { resetKickoff } = awaitImport(); resetKickoff(m, 1 - e.team); }
        if (["corner", "goalkick", "throwin", "foul"].includes(e.type)) {
          setpieces++;
          m.ball.x = PITCH.cx; m.ball.y = PITCH.cy; m.ball.z = 0; m.ball.vx = m.ball.vy = m.ball.vz = 0;
          m.owner = m.players.find(p => p.team === e.team && p.role === "CM");
        }
      }
      advanceMatchClock(m, dt);
    }
    if (half === 1) swapEndsForSecondHalf(m);
  }
  check("AI match produces passes", m.stats.passes[0] + m.stats.passes[1] >= 6,
        `passes=${m.stats.passes.join("/")}`);
  check("AI match produces shots", m.stats.shots[0] + m.stats.shots[1] >= 4,
        `shots=${m.stats.shots.join("/")}`);
  check("AI match stays on the pitch", m.players.every(p => p.x > PITCH.left - 60 && p.x < PITCH.right + 60));
  check("stamina is spent and recovered in range",
        m.players.every(p => p.stamina >= 0 && p.stamina <= 1));
  console.log(`INFO goals=${goals} setpieces=${setpieces} score=${m.score.join("-")} ` +
              `saves=${m.stats.saves.join("/")} headers=${m.stats.headers.join("/")}`);
}
function awaitImport() { return matchStateModule; }
import * as matchStateModule from "../game/src/match-state.js";

check("clock formats 63:24 in the second half", formatMatchClock(2, 40.9, false) === "63:24",
      formatMatchClock(2, 40.9, false));
check("golden goal clock label", formatMatchClock(2, 100, true) === "GOLDEN GOAL");

// A loose ball rolling slowly must be collectable; a hot shot must test the keeper.
{
  const m = createMatch(); m.phase = "play"; m.owner = null;
  const cm = m.players.find(p => p.team === 0 && p.role === "CM");
  m.ball.x = cm.x + 10; m.ball.y = cm.y; m.ball.z = 0; m.ball.vx = 40; m.ball.vy = 0;
  tryCollectLooseBall(m, []);
  check("loose ball collected", m.owner === cm);
  check("ball speed helper", ballSpeed({ vx: 3, vy: 4 }) === 5);
  kickBall(m.ball, 0, 500, 100, cm);
  check("kick sets loft", m.ball.vz === 100 && m.ball.loose === true);
}

console.log(failures ? `${failures} FAILURE(S)` : "ALL SIM CHECKS PASSED");
process.exit(failures ? 1 : 0);
