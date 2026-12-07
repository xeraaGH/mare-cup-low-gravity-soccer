// Match state: two astronaut crews, halves, golden goal, stats, set pieces.
// One job: hold the truth about the match; other modules move it forward.
import { PITCH, HALF_SECONDS } from "./pitch-geometry.js";

export const TEAMS = [
  { id: 0, name: "TRANQUILITY", short: "TRA", kit: "#19d3e6", trim: "#eafcff", dark: "#0b6d80" },
  { id: 1, name: "TYCHO", short: "TYC", kit: "#ff7a1a", trim: "#fff1e2", dark: "#9a3d05" },
];
// role, home position as a fraction of the pitch for a team attacking right.
const FORMATION = [
  ["GK", 0.035, 0.50], ["LB", 0.20, 0.22], ["RB", 0.20, 0.78],
  ["CM", 0.38, 0.50], ["LW", 0.56, 0.24], ["ST", 0.62, 0.58],
];
const NAMES = [["Voss", "Ibarra", "Kade", "Mireille", "Okonkwo", "Petrov"],
               ["Hale", "Rios", "Anselm", "Bruna", "Kovacs", "Duarte"]];

export function makeAstronaut(team, index, dir) {
  const [role, fx, fy] = FORMATION[index];
  const homeX = dir > 0 ? PITCH.left + fx * PITCH.width : PITCH.right - fx * PITCH.width;
  return {
    team, index, role, name: NAMES[team][index],
    x: homeX, y: PITCH.top + fy * PITCH.height, homeX, homeY: PITCH.top + fy * PITCH.height,
    vx: 0, vy: 0, hop: Math.random() * 6.28, hopHeight: 0, facing: dir,
    facingAngle: dir > 0 ? 0 : Math.PI, holdTimer: 1, decideTimer: Math.random() * 0.6,
    stamina: 1, speed: role === "GK" ? 150 : 168 + (index % 3) * 9,
    dive: 0, diveDirY: 0, tackleCooldown: 0, stun: 0, kickAnim: 0, celebrate: 0,
  };
}

export function createMatch() {
  const match = {
    phase: "menu", // menu | play | goal | setpiece | halftime | fulltime
    phaseTimer: 0, half: 1, elapsed: 0, goldenGoal: false, paused: false,
    score: [0, 0], attackDir: [1, -1],
    players: [], ball: null, owner: null, controlled: null,
    banner: "", bannerSub: "", lastTouchTeam: 0, charge: 0, charging: false,
    stats: { shots: [0, 0], passes: [0, 0], possession: [0, 0], saves: [0, 0], headers: [0, 0] },
    crowdExcitement: 0.25, shake: 0, time: 0, message: "", messageTimer: 0,
    dust: [], trail: [], scorerName: "", difficulty: 1,
  };
  resetKickoff(match, 0);
  return match;
}

export function resetKickoff(match, kickoffTeam) {
  match.players = [];
  for (let team = 0; team < 2; team++)
    for (let i = 0; i < FORMATION.length; i++)
      match.players.push(makeAstronaut(team, i, match.attackDir[team]));
  match.ball = { x: PITCH.cx, y: PITCH.cy, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, loose: false, shot: false, lastKicker: null };
  const striker = match.players.find(p => p.team === kickoffTeam && p.role === "ST");
  striker.x = PITCH.cx - match.attackDir[kickoffTeam] * 26; striker.y = PITCH.cy;
  match.owner = striker; match.lastTouchTeam = kickoffTeam;
  match.controlled = match.players.find(p => p.team === 0 && p.role === "CM");
  match.charge = 0; match.charging = false; match.trail = [];
}

export function swapEndsForSecondHalf(match) {
  match.half = 2; match.elapsed = 0;
  match.attackDir = [-1, 1];
  for (const p of match.players) p.stamina = Math.min(1, p.stamina + 0.45);
  resetKickoff(match, 1);
}

export function advanceMatchClock(match, dt) {
  if (match.phase !== "play") return null;
  match.elapsed += dt;
  if (match.owner) match.stats.possession[match.owner.team] += dt;
  if (match.elapsed < HALF_SECONDS || match.goldenGoal) return null;
  if (match.half === 1) return "halftime";
  if (match.score[0] === match.score[1]) {
    match.goldenGoal = true; match.elapsed = HALF_SECONDS;
    match.banner = "GOLDEN GOAL"; match.bannerSub = "Next goal wins the Mare Cup";
    return "golden";
  }
  return "fulltime";
}

export function possessionPercent(match, team) {
  const total = match.stats.possession[0] + match.stats.possession[1];
  return total <= 0 ? 50 : Math.round((match.stats.possession[team] / total) * 100);
}
export function teamPlayers(match, team) { return match.players.filter(p => p.team === team); }
export function opponentsOf(match, player) { return match.players.filter(p => p.team !== player.team); }
