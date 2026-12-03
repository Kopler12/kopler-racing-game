// Input — keyboard driving and mouse clicks on the screen buttons.
// One clear job: turn raw key and pointer events into one clean state
// the game loop reads every frame.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    up: false,
    down: false,
    left: false,
    right: false,
    handbrake: false,
    // Set by a click or Enter: consumed once by the game loop.
    confirm: false,
    restart: false,
    clickX: 0,
    clickY: 0,
    clicked: false,
  };

  const downKeys = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'Enter', 'KeyR']);
  window.addEventListener('keydown', (event) => {
    if (downKeys.has(event.code)) event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Enter') state.confirm = true;
    if (event.code === 'KeyR') state.restart = true;
    sync();
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
    sync();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    sync();
  });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.clickX = (event.clientX - rect.left) * (canvas.width / rect.width);
    state.clickY = (event.clientY - rect.top) * (canvas.height / rect.height);
    state.clicked = true;
    state.confirm = true;
  });

  function sync() {
    state.up = keys.has('ArrowUp') || keys.has('KeyW');
    state.down = keys.has('ArrowDown') || keys.has('KeyS');
    state.left = keys.has('ArrowLeft') || keys.has('KeyA');
    state.right = keys.has('ArrowRight') || keys.has('KeyD');
    state.handbrake = keys.has('Space');
  }
  return state;
}

// The driving intent for one frame, from the input state.
export function driveFromInput(input) {
  return {
    steer: (input.left ? -1 : 0) + (input.right ? 1 : 0),
    throttle: input.up ? 1 : 0,
    brake: input.down ? 1 : 0,
    handbrake: input.handbrake,
  };
}
