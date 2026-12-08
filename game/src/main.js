// Sepak Bola Senja — entry point: game loop, screens and the ?shot= demo mode.
import { createWorld, controlledPlayer, step, startMatch } from './world.js';
import { createInput } from './input.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const input = createInput(canvas);

let world;
let paused = false;
if (shot) {
  // Demo mode: a frozen staged frame, so screenshots are stable renders.
  world = stageShot(shot);
  drawWorld(ctx, world, controlledPlayer(world));
} else {
  world = createWorld(Date.now() % 2147483647);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, Math.max(0.001, (now - last) / 1000));
    last = now;
    if (world.phase === 'menu' && (input.keys.has('Enter') || input.clickedAt)) {
      input.clickedAt = null;
      startMatch(world);
    }
    if (world.phase === 'fulltime' && (input.keys.has('KeyR') || input.clickedAt)) {
      input.clickedAt = null;
      startMatch(world);
    }
    if (input.keys.has('KeyP') && world.phase === 'play') {
      input.keys.delete('KeyP');
      paused = !paused;
    }
    if (!paused) step(world, input, dt);
    drawWorld(ctx, world, controlledPlayer(world));
    if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('JEDA — tekan P untuk lanjut', canvas.width / 2, canvas.height / 2);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
