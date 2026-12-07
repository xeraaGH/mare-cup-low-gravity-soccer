// Pitch geometry for the regolith field raked flat inside a shallow lunar crater.
// One job: every measurement the simulation and the renderer agree on.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { left: 118, right: 1162, top: 176, bottom: 642 };
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;
PITCH.cx = (PITCH.left + PITCH.right) / 2;
PITCH.cy = (PITCH.top + PITCH.bottom) / 2;
export const GOAL = { mouthTop: PITCH.cy - 62, mouthBottom: PITCH.cy + 62, depth: 38, postRadius: 5 };
export const BOX = { width: 150, top: PITCH.cy - 138, bottom: PITCH.cy + 138 };
export const SIX_YARD = { width: 58, top: PITCH.cy - 74, bottom: PITCH.cy + 74 };
export const MOON_GRAVITY = 150; // px/s^2: one sixth of Earth, so shots hang in the black sky
export const HALF_SECONDS = 100; // real seconds per half, shown as 45 match minutes

export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function insidePitch(p, margin = 0) {
  return p.x >= PITCH.left - margin && p.x <= PITCH.right + margin &&
         p.y >= PITCH.top - margin && p.y <= PITCH.bottom + margin;
}
export function goalMouthY(y) { return y > GOAL.mouthTop + 4 && y < GOAL.mouthBottom - 4; }
// dir = +1 attacks the right-hand goal, -1 attacks the left-hand goal.
export function attackedGoalX(dir) { return dir > 0 ? PITCH.right : PITCH.left; }
export function defendedGoalX(dir) { return dir > 0 ? PITCH.left : PITCH.right; }
export function formatMatchClock(half, elapsedInHalf, goldenGoal) {
  if (goldenGoal) return "GOLDEN GOAL";
  const minutes = (half - 1) * 45 + Math.min(45, (elapsedInHalf / HALF_SECONDS) * 45);
  const whole = Math.floor(minutes);
  const seconds = Math.floor((minutes - whole) * 60);
  return `${String(whole).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
