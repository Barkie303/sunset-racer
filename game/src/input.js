// input.js — keyboard, mouse and touch driving controls, normalised to
// one input object the race update reads: up/down/left/right/nitro plus
// an analog steerAxis from the mouse.

export function makeInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false, nitro: false,
    steerAxis: 0, startPressed: false, pausePressed: false, restartPressed: false,
    menuLeft: false, menuRight: false, menuUp: false, menuDown: false, cupPressed: false,
  };
  const keys = {};
  const setFromKeys = () => {
    input.up = !!(keys.ArrowUp || keys.KeyW);
    input.down = !!(keys.ArrowDown || keys.KeyS);
    input.left = !!(keys.ArrowLeft || keys.KeyA);
    input.right = !!(keys.ArrowRight || keys.KeyD);
    input.nitro = !!(keys.ShiftLeft || keys.ShiftRight || keys.Space);
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys[e.code] = true;
    setFromKeys();
    if (e.code === 'Enter') input.startPressed = true;
    if (e.code === 'KeyP') input.pausePressed = true;
    if (e.code === 'KeyR') input.restartPressed = true;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.menuLeft = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.menuRight = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.menuUp = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.menuDown = true;
    if (e.code === 'KeyC') input.cupPressed = true;
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; setFromKeys(); });

  // mouse: horizontal position steers, holding the button accelerates,
  // right button (or double-hold) fires nitro
  let mouseDown = false;
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    input.steerAxis = Math.max(-1, Math.min(1, nx * 1.6));
  });
  canvas.addEventListener('pointerdown', (e) => {
    mouseDown = true;
    if (e.button === 2) input.nitro = true;
    else input.up = true;
    input.startPressed = true;
  });
  window.addEventListener('pointerup', () => {
    if (mouseDown) { mouseDown = false; setFromKeys(); }
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerleave', () => { input.steerAxis = 0; });
  return input;
}

// Edge-triggered buttons are consumed once per frame by the game loop.
export function consumePresses(input) {
  const pressed = {
    start: input.startPressed, pause: input.pausePressed, restart: input.restartPressed,
    menuLeft: input.menuLeft, menuRight: input.menuRight,
    menuUp: input.menuUp, menuDown: input.menuDown, cup: input.cupPressed,
  };
  input.startPressed = input.pausePressed = input.restartPressed = false;
  input.menuLeft = input.menuRight = input.menuUp = input.menuDown = input.cupPressed = false;
  return pressed;
}
