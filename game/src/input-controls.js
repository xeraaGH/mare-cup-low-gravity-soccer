// Input: keyboard and mouse, one job — report intentions, never move anyone directly.
export function createInput(canvas) {
  const input = {
    keys: new Set(), pressed: new Set(), mouseX: 900, mouseY: 360,
    mouseDown: false, clicked: false, shotHeld: false, shotReleased: false,
  };
  window.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) e.preventDefault();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
    if (key === " " || key === "l") input.shotHeld = true;
  });
  window.addEventListener("keyup", (e) => {
    const key = e.key.toLowerCase();
    input.keys.delete(key);
    if (key === " " || key === "l") { input.shotHeld = false; input.shotReleased = true; }
  });
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((e.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener("mousedown", () => { input.mouseDown = true; input.clicked = true; });
  window.addEventListener("mouseup", () => { input.mouseDown = false; });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  return input;
}

export function movementVector(input) {
  let x = 0, y = 0;
  if (input.keys.has("a") || input.keys.has("arrowleft")) x -= 1;
  if (input.keys.has("d") || input.keys.has("arrowright")) x += 1;
  if (input.keys.has("w") || input.keys.has("arrowup")) y -= 1;
  if (input.keys.has("s") || input.keys.has("arrowdown")) y += 1;
  const len = Math.hypot(x, y);
  return len ? { x: x / len, y: y / len } : { x: 0, y: 0 };
}
export function sprintHeld(input) { return input.keys.has("shift"); }
export function consumePress(input, ...keys) {
  for (const key of keys) if (input.pressed.has(key)) { input.pressed.delete(key); return true; }
  return false;
}
export function endInputFrame(input) {
  input.pressed.clear();
  input.clicked = false;
  input.shotReleased = false;
}
export function aimAngleFrom(input, player) {
  return Math.atan2(input.mouseY - player.y, input.mouseX - player.x);
}
