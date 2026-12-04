// Voidlight Expedition — keyboard and mouse input.
// Arrows or WASD steer and thrust, Shift boosts, E scans, Space mines,
// F docks or lands, P pauses, M mutes. A mouse click plots a course: the
// autopilot turns the ship toward the clicked point and thrusts.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    turn: 0,
    thrust: false,
    boost: false,
    scanPressed: false,
    mineHeld: false,
    dockPressed: false,
    pausePressed: false,
    mutePressed: false,
    startPressed: false,
    waypoint: null, // { x, y } in world coordinates, or null
    mouse: { x: 0, y: 0 },
  };

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'KeyE') input.scanPressed = true;
    if (event.code === 'KeyF') input.dockPressed = true;
    if (event.code === 'KeyP' || event.code === 'Escape') input.pausePressed = true;
    if (event.code === 'KeyM') input.mutePressed = true;
    if (event.code === 'Enter' || event.code === 'Space') input.startPressed = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
    input.clicked = true;
  });

  input.poll = () => {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    const up = keys.has('ArrowUp') || keys.has('KeyW');
    input.turn = (right ? 1 : 0) - (left ? 1 : 0);
    input.thrust = up || keys.has('Space');
    input.boost = keys.has('ShiftLeft') || keys.has('ShiftRight');
    input.mineHeld = keys.has('Space');
    // A fresh click clears the manual turn: the autopilot takes over.
    if (input.clicked) {
      input.clicked = false;
      input.waypointClicked = true;
    }
    return input;
  };

  input.consume = (name) => {
    const value = input[name];
    input[name] = false;
    return value;
  };

  input.clearWaypoint = () => { input.waypoint = null; };
  return input;
}
