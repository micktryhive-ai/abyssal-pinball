// ABYSSAL pinball — keyboard + mouse input. Z / Left arrow = left flipper,
// M / Right arrow = right flipper, Space = plunger (hold to charge, release
// to launch), P = pause, R = restart, H = guide overlay, B = Ritual Book,
// Enter = confirm / start. Mouse: click left / right half fires the matching
// flipper; click the plunger lane charges and releases the plunger.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_OVERLAY = 8;
export const ACTION_BOOK = 16;

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered, consumed by takeActions()
  const input = {
    left: false, right: false, plungerHeld: false,
    mouseLeft: false, mouseRight: false, mousePlunger: false,
  };
  function key(e) {
    return e.code || e.key;
  }
  function down(e) {
    const k = key(e);
    if (['Space', 'ArrowLeft', 'ArrowRight', 'KeyZ', 'KeyM'].includes(k)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
    sync();
  }
  function up(e) {
    keys.delete(key(e));
    sync();
  }
  function sync() {
    input.left = keys.has('KeyZ') || keys.has('ArrowLeft') || input.mouseLeft;
    input.right = keys.has('KeyM') || keys.has('ArrowRight') || input.mouseRight;
    input.plungerHeld = keys.has('Space') || input.mousePlunger;
  }
  function mouseDown(e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    if (x > 1060) { input.mousePlunger = true; }
    else if (x < 640) { input.mouseLeft = true; pressed.add('MouseL'); }
    else { input.mouseRight = true; pressed.add('MouseR'); }
    sync();
  }
  function mouseUp(e) {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    if (x > 1060) input.mousePlunger = false;
    else if (x < 640) input.mouseLeft = false;
    else input.mouseRight = false;
    sync();
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousedown', mouseDown);
  window.addEventListener('mouseup', mouseUp);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.takeActions = function takeActions() {
    let a = 0;
    for (const k of pressed) {
      if (k === 'Enter' || k === 'Space' || k === 'MouseL' || k === 'MouseR') a |= ACTION_CONFIRM;
      if (k === 'KeyP' || k === 'Escape') a |= ACTION_PAUSE;
      if (k === 'KeyR') a |= ACTION_RESTART;
      if (k === 'KeyH') a |= ACTION_OVERLAY;
      if (k === 'KeyB') a |= ACTION_BOOK;
    }
    pressed.clear();
    return a;
  };
  input.consumePlungerRelease = function consumePlungerRelease() {
    return !input.plungerHeld;
  };
  return input;
}
