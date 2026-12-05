// Keyboard + mouse. Arrow keys / WASD steer and thrust, Space brakes, E scans,
// P pauses, M mutes, R restarts, Enter starts. Clicking a planet sets it as the
// nav target (a line is drawn to it); clicking empty space clears the target.
export const ACTION_START = 'start';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_RESTART = 'restart';

export function createInput(canvas, onAction) {
  const keys = new Set();
  const state = {
    left: false, right: false, thrust: false, brake: false, scan: false,
    click: null,
  };

  function readKeys() {
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.thrust = keys.has('ArrowUp') || keys.has('KeyW');
    state.brake = keys.has('Space');
    state.scan = keys.has('KeyE');
  }

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') onAction(ACTION_START);
    if (event.code === 'KeyP' || event.code === 'Escape') onAction(ACTION_PAUSE);
    if (event.code === 'KeyM') onAction(ACTION_MUTE);
    if (event.code === 'KeyR') onAction(ACTION_RESTART);
    readKeys();
  }

  function onKeyUp(event) {
    keys.delete(event.code);
    readKeys();
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    state.click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);
  readKeys();
  return state;
}

/** Take (and clear) the latest click, in canvas pixels, or null. */
export function takeClick(input) {
  const click = input.click;
  input.click = null;
  return click;
}
