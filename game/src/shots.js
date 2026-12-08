// Sepak Bola Senja — demo states for the submission screenshots.
// One clear job: stage a fixed, deterministic world per ?shot= name.
import { PITCH, GOAL } from './config.js';
import { createWorld } from './world.js';

export function stageShot(name) {
  const world = createWorld(20261208);
  const homeFW = world.players.find((p) => p.team === 'home' && p.role === 'FW');
  const awayDF = world.players.find((p) => p.team === 'away' && p.role === 'DF');
  if (name === 'menu') {
    world.phase = 'menu';
    return world;
  }
  if (name === 'play') {
    world.phase = 'play';
    world.clock = 78;
    world.time = 12;
    homeFW.x = PITCH.w / 2 - 30;
    homeFW.y = PITCH.h / 2 + 10;
    world.ball.owner = homeFW;
    awayDF.x = PITCH.w / 2 + 90;
    awayDF.y = PITCH.h / 2 - 40;
    return world;
  }
  if (name === 'goal') {
    world.phase = 'goal';
    world.clock = 64;
    world.time = 26;
    world.score = { home: 1, away: 0 };
    world.banner = 'GOOOL!';
    world.bannerSub = 'Garuda Senja mencetak gol';
    world.excitement = 1;
    world.ball.x = PITCH.w - PITCH.margin - 8;
    world.ball.y = PITCH.h / 2 - 10;
    world.ball.vx = 0;
    world.ball.vy = 0;
    homeFW.x = PITCH.w - PITCH.margin - 90;
    homeFW.y = PITCH.h / 2 + 60;
    for (let i = 0; i < 60; i++) {
      world.particles.push({
        x: PITCH.w - PITCH.margin - 10 - world.rng() * 160,
        y: PITCH.h / 2 - 60 + world.rng() * 120,
        vx: 0,
        vy: 0,
        color: ['#ffd23e', '#ff5d5d', '#4ecb71', '#4ea8ff', '#ff9de2'][i % 5],
        life: 1.4,
        size: 4 + world.rng() * 5,
      });
    }
    return world;
  }
  if (name === 'fulltime') {
    world.phase = 'fulltime';
    world.clock = 0;
    world.time = 90;
    world.score = { home: 2, away: 1 };
    world.winner = 'Garuda Senja';
    return world;
  }
  world.phase = 'menu';
  return world;
}
