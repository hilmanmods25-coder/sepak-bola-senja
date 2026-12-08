// Sepak Bola Senja — input: keyboard and mouse, mapped to pitch coordinates.
// One clear job: turn key presses and clicks into game intents.
export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 0, y: 0 },
    moveTarget: null,
    clickKick: null,
    shootPressed: false,
    passPressed: false,
    clickedAt: null,
  };

  function toPitch(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'Space' && !e.repeat) input.shootPressed = true;
    if (e.code === 'KeyX' && !e.repeat) input.passPressed = true;
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
  });
  canvas.addEventListener('mousemove', (e) => {
    input.mouse = toPitch(e.clientX, e.clientY);
  });
  canvas.addEventListener('click', (e) => {
    const p = toPitch(e.clientX, e.clientY);
    input.clickedAt = p;
    // A click on the pitch is a move target; if you own the ball it becomes a kick.
    input.moveTarget = p;
    input.clickKick = p;
  });
  return input;
}
