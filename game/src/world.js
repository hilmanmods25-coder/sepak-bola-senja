// Sepak Bola Senja — world: state, physics, AI and the match flow.
// One clear job: everything that happens on the pitch, frame by frame.
import { PITCH, GOAL, MATCH_SECONDS, SPEEDS, STAMINA, BALL, PLAYER } from './config.js';
import { mulberry32, range } from './random.js';

const HOME_SPOTS = [
  { role: 'GK', x: 0.06, y: 0.5 },
  { role: 'DF', x: 0.28, y: 0.28 },
  { role: 'DF', x: 0.28, y: 0.72 },
  { role: 'FW', x: 0.48, y: 0.5 },
];
const NUMBERS = { GK: 1, DF: 4, FW: 9 };

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const inner = { x0: PITCH.margin, y0: PITCH.margin, x1: PITCH.w - PITCH.margin, y1: PITCH.h - PITCH.margin };
  const players = [];
  for (const side of ['home', 'away']) {
    const dir = side === 'home' ? 1 : -1;
    HOME_SPOTS.forEach((spot, i) => {
      const fx = side === 'home' ? spot.x : 1 - spot.x;
      players.push({
        id: `${side}-${i}`,
        team: side,
        role: spot.role,
        num: NUMBERS[spot.role] + (spot.role === 'DF' ? i - 1 : 0),
        x: inner.x0 + fx * (inner.x1 - inner.x0),
        y: inner.y0 + spot.y * (inner.y1 - inner.y0),
        hx: inner.x0 + fx * (inner.x1 - inner.x0),
        hy: inner.y0 + spot.y * (inner.y1 - inner.y0),
        vx: 0,
        vy: 0,
        dir,
        stamina: STAMINA.max,
        stealCd: 0,
        think: 0,
      });
    });
  }
  const crowd = [];
  const crowdColors = ['#ff5d5d', '#ffd23e', '#4ecb71', '#4ea8ff', '#ff9de2', '#ffffff'];
  for (let i = 0; i < 220; i++) {
    const top = rng() < 0.5;
    crowd.push({
      x: range(rng, 30, PITCH.w - 30),
      y: top ? range(rng, 8, 34) : range(rng, PITCH.h - 34, PITCH.h - 8),
      color: crowdColors[Math.floor(rng() * crowdColors.length)],
      phase: rng() * Math.PI * 2,
    });
  }
  return {
    players,
    ball: { x: PITCH.w / 2, y: PITCH.h / 2, vx: 0, vy: 0, owner: null, lastTouch: null },
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    phase: 'menu',
    goalTimer: 0,
    banner: '',
    bannerSub: '',
    particles: [],
    crowd,
    excitement: 0,
    time: 0,
    winner: '',
    rng,
    kickoffDone: false,
  };
}

export function controlledPlayer(world) {
  // You control the Garuda Senja outfield player nearest the ball.
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== 'home' || p.role === 'GK') continue;
    const d = Math.hypot(p.x - world.ball.x, p.y - world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function goalTargetX(world, team) {
  return team === 'home' ? PITCH.w - PITCH.margin : PITCH.margin;
}

function kickBall(world, player, tx, ty, power) {
  const dx = tx - world.ball.x;
  const dy = ty - world.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  world.ball.owner = null;
  world.ball.vx = (dx / d) * power;
  world.ball.vy = (dy / d) * power;
  world.ball.lastTouch = player;
}

export function shootAtGoal(world, player) {
  const gx = goalTargetX(world, player.team);
  const gy = PITCH.h / 2 + (world.rng() - 0.5) * (GOAL.mouth - 40);
  kickBall(world, player, gx, gy, SPEEDS.shoot);
}

export function passToTeammate(world, player) {
  const mates = world.players.filter((p) => p.team === player.team && p !== player);
  let best = null;
  let bestScore = -Infinity;
  const gx = goalTargetX(world, player.team);
  for (const m of mates) {
    const ahead = (m.x - player.x) * player.dir;
    const dist = Math.hypot(m.x - player.x, m.y - player.y);
    const score = ahead * 2 - dist * 0.4 + (m.role === 'FW' ? 40 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (!best) return;
  kickBall(world, player, best.x + best.vx * 0.25, best.y + best.vy * 0.25, SPEEDS.pass);
}

function spawnConfetti(world, x, y) {
  for (let i = 0; i < 90; i++) {
    world.particles.push({
      x,
      y,
      vx: (world.rng() - 0.5) * 320,
      vy: -world.rng() * 320 - 40,
      color: ['#ffd23e', '#ff5d5d', '#4ecb71', '#4ea8ff', '#ff9de2'][i % 5],
      life: 1.4 + world.rng(),
      size: 4 + world.rng() * 5,
    });
  }
}

function onGoal(world, scoringTeam) {
  world.score[scoringTeam] += 1;
  world.phase = 'goal';
  world.goalTimer = 2.4;
  const scorer = scoringTeam === 'home' ? 'Garuda Senja' : 'Komodo Biru';
  world.banner = 'GOOOL!';
  world.bannerSub = `${scorer} mencetak gol`;
  world.excitement = 1;
  const gx = scoringTeam === 'home' ? PITCH.w - PITCH.margin - 10 : PITCH.margin + 10;
  spawnConfetti(world, gx, PITCH.h / 2);
}

function resetKickoff(world) {
  const inner = { x0: PITCH.margin, y0: PITCH.margin, x1: PITCH.w - PITCH.margin, y1: PITCH.h - PITCH.margin };
  for (const p of world.players) {
    p.x = p.hx;
    p.y = p.hy;
    p.vx = 0;
    p.vy = 0;
    p.stamina = STAMINA.max;
    p.stealCd = 0;
  }
  world.ball.x = PITCH.w / 2;
  world.ball.y = PITCH.h / 2;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.owner = null;
  world.ball.lastTouch = null;
  world.particles = [];
  world.excitement = 0;
  world.kickoffDone = false;
  void inner;
}

function movePlayer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const s = Math.min(speed, (d / dt) * 0.9);
  p.vx = (dx / d) * s;
  p.vy = (dy / d) * s;
}

function updateAI(world, p, dt) {
  const ball = world.ball;
  const gx = goalTargetX(world, p.team);
  const ownGoalX = p.team === 'home' ? PITCH.margin : PITCH.w - PITCH.margin;
  p.think -= dt;
  if (p.role === 'GK') {
    // Goalkeeper shadows the ball on his line, rushes out for a loose ball close in.
    const looseNear = !ball.owner && Math.abs(ball.x - ownGoalX) < 150;
    if (looseNear) {
      movePlayer(p, ball.x, ball.y, SPEEDS.walk * 1.25, dt);
    } else {
      const ty = PITCH.h / 2 + (ball.y - PITCH.h / 2) * 0.45;
      movePlayer(p, ownGoalX + p.dir * 26, ty, SPEEDS.walk, dt);
    }
    if (ball.owner === p) {
      // Clear upfield after a short hold.
      kickBall(world, p, PITCH.w / 2 + p.dir * 200, PITCH.h / 2 + (world.rng() - 0.5) * 160, SPEEDS.pass);
    }
    return;
  }
  const hasBall = ball.owner === p;
  if (hasBall) {
    const distGoal = Math.hypot(gx - p.x, PITCH.h / 2 - p.y);
    if (distGoal < SPEEDS.aiShootRange) {
      shootAtGoal(world, p);
      return;
    }
    // Dribble toward goal, veering away from the nearest opponent.
    let ty = PITCH.h / 2;
    let nearest = null;
    let nd = Infinity;
    for (const o of world.players) {
      if (o.team === p.team) continue;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      if (d < nd) {
        nd = d;
        nearest = o;
      }
    }
    if (nearest && nd < 70) ty = p.y + (p.y > nearest.y ? 60 : -60);
    movePlayer(p, gx, ty, SPEEDS.walk * 1.05, dt);
    if (p.think <= 0 && nd < 60) {
      passToTeammate(world, p);
      p.think = 2.5;
    }
    return;
  }
  const teamHasBall = ball.owner && ball.owner.team === p.team;
  const isClosest = world.players
    .filter((q) => q.team === p.team && q.role !== 'GK')
    .every((q) => q === p || Math.hypot(q.x - ball.x, q.y - ball.y) >= Math.hypot(p.x - ball.x, p.y - ball.y));
  if (!ball.owner || !teamHasBall) {
    // Chase the ball if closest, otherwise hold a support spot.
    if (isClosest) {
      movePlayer(p, ball.x, ball.y, SPEEDS.walk * 1.12, dt);
    } else {
      movePlayer(p, p.hx + p.dir * 40, p.hy, SPEEDS.walk * 0.8, dt);
    }
  } else {
    // Support the carrier: push up the pitch.
    movePlayer(p, p.hx + p.dir * 90, p.hy, SPEEDS.walk * 0.9, dt);
  }
}

export function step(world, input, dt) {
  world.time += dt;
  world.excitement = Math.max(0, world.excitement - dt * 0.35);
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 520 * dt;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);

  if (world.phase === 'goal') {
    world.goalTimer -= dt;
    if (world.goalTimer <= 0) {
      world.banner = '';
      world.bannerSub = '';
      if (world.clock <= 0) {
        endMatch(world);
      } else {
        resetKickoff(world);
        world.phase = 'play';
      }
    }
    return;
  }
  if (world.phase !== 'play') return;

  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    endMatch(world);
    return;
  }

  const me = controlledPlayer(world);
  // Controlled player: keyboard move, sprint with stamina, mouse click-to-move.
  if (me) {
    let mx = (input.keys.has('KeyD') || input.keys.has('ArrowRight') ? 1 : 0) - (input.keys.has('KeyA') || input.keys.has('ArrowLeft') ? 1 : 0);
    let my = (input.keys.has('KeyS') || input.keys.has('ArrowDown') ? 1 : 0) - (input.keys.has('KeyW') || input.keys.has('ArrowUp') ? 1 : 0);
    if (mx === 0 && my === 0 && input.moveTarget) {
      mx = input.moveTarget.x - me.x;
      my = input.moveTarget.y - me.y;
      const d = Math.hypot(mx, my);
      if (d < 8) {
        input.moveTarget = null;
      } else {
        mx /= d;
        my /= d;
      }
    } else if (mx !== 0 || my !== 0) {
      input.moveTarget = null;
      const d = Math.hypot(mx, my);
      mx /= d;
      my /= d;
    }
    const sprinting = input.keys.has('ShiftLeft') || input.keys.has('ShiftRight');
    const wantSprint = sprinting && me.stamina > 1 && (mx !== 0 || my !== 0);
    const speed = wantSprint ? SPEEDS.sprint : SPEEDS.walk;
    if (wantSprint) me.stamina = Math.max(0, me.stamina - STAMINA.drainPerSec * dt);
    else me.stamina = Math.min(STAMINA.max, me.stamina + STAMINA.regenPerSec * dt);
    me.vx = mx * speed;
    me.vy = my * speed;
    if (input.shootPressed) {
      input.shootPressed = false;
      if (world.ball.owner === me) shootAtGoal(world, me);
    }
    if (input.passPressed) {
      input.passPressed = false;
      if (world.ball.owner === me) passToTeammate(world, me);
    }
    if (input.clickKick) {
      const kick = input.clickKick;
      input.clickKick = null;
      if (world.ball.owner === me) {
        const d = Math.hypot(kick.x - world.ball.x, kick.y - world.ball.y);
        kickBall(world, me, kick.x, kick.y, Math.min(SPEEDS.shoot, 320 + d));
      }
    }
  }

  // AI for everyone else.
  for (const p of world.players) {
    if (p !== me) updateAI(world, p, dt);
    p.stealCd = Math.max(0, p.stealCd - dt);
  }

  // Integrate players, keep them on the pitch.
  for (const p of world.players) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.x = Math.max(PITCH.margin + 8, Math.min(PITCH.w - PITCH.margin - 8, p.x));
    p.y = Math.max(PITCH.margin + 8, Math.min(PITCH.h - PITCH.margin - 8, p.y));
  }
  // Gentle separation so players never stack.
  for (let i = 0; i < world.players.length; i++) {
    for (let j = i + 1; j < world.players.length; j++) {
      const a = world.players[i];
      const b = world.players[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0 && d < PLAYER.radius * 2) {
        const push = ((PLAYER.radius * 2 - d) / 2) * 0.6;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }

  // Ball: owned ball rides at the carrier's feet, loose ball rolls and bounces.
  const ball = world.ball;
  if (ball.owner) {
    const o = ball.owner;
    const fx = o.vx !== 0 || o.vy !== 0 ? o.vx / (Math.hypot(o.vx, o.vy) || 1) : o.dir;
    const fy = o.vx !== 0 || o.vy !== 0 ? o.vy / (Math.hypot(o.vx, o.vy) || 1) : 0;
    ball.x = o.x + fx * (PLAYER.radius + BALL.radius + 2);
    ball.y = o.y + fy * (PLAYER.radius + BALL.radius + 2);
    ball.vx = 0;
    ball.vy = 0;
    // Tackle: an opponent touching the carrier steals the ball.
    for (const q of world.players) {
      if (q.team === o.team || q.stealCd > 0) continue;
      if (Math.hypot(q.x - o.x, q.y - o.y) < PLAYER.stealRange + 4) {
        ball.owner = q;
        o.stealCd = PLAYER.stealCooldown;
        q.stealCd = 0.4;
        break;
      }
    }
  } else {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const damp = Math.pow(BALL.friction, dt * 60);
    ball.vx *= damp;
    ball.vy *= damp;
    if (Math.hypot(ball.vx, ball.vy) < BALL.stopSpeed) {
      ball.vx = 0;
      ball.vy = 0;
    }
    const top = PITCH.margin;
    const bottom = PITCH.h - PITCH.margin;
    const left = PITCH.margin;
    const right = PITCH.w - PITCH.margin;
    const midY = PITCH.h / 2;
    const inMouth = Math.abs(ball.y - midY) < GOAL.mouth / 2;
    if (ball.y < top + BALL.radius) {
      ball.y = top + BALL.radius;
      ball.vy = Math.abs(ball.vy) * 0.7;
    }
    if (ball.y > bottom - BALL.radius) {
      ball.y = bottom - BALL.radius;
      ball.vy = -Math.abs(ball.vy) * 0.7;
    }
    if (ball.x < left + BALL.radius) {
      if (inMouth && ball.vx < 0) {
        onGoal(world, 'away');
        return;
      }
      ball.x = left + BALL.radius;
      ball.vx = Math.abs(ball.vx) * 0.7;
    }
    if (ball.x > right - BALL.radius) {
      if (inMouth && ball.vx > 0) {
        onGoal(world, 'home');
        return;
      }
      ball.x = right - BALL.radius;
      ball.vx = -Math.abs(ball.vx) * 0.7;
    }
    // Pickup: nearest player claims a slow loose ball.
    if (Math.hypot(ball.vx, ball.vy) < 260) {
      let best = null;
      let bestD = Infinity;
      for (const p of world.players) {
        const d = Math.hypot(p.x - ball.x, p.y - ball.y);
        if (d < bestD) {
          bestD = d;
          best = p;
        }
      }
      if (best && bestD < PLAYER.pickupRange + 4) {
        ball.owner = best;
        ball.lastTouch = best;
      }
    }
  }
}

function endMatch(world) {
  world.phase = 'fulltime';
  world.banner = '';
  world.bannerSub = '';
  if (world.score.home > world.score.away) world.winner = 'Garuda Senja';
  else if (world.score.away > world.score.home) world.winner = 'Komodo Biru';
  else world.winner = 'Seri';
}

export function startMatch(world) {
  resetKickoff(world);
  world.score = { home: 0, away: 0 };
  world.clock = MATCH_SECONDS;
  world.phase = 'play';
  world.banner = 'Kick-off!';
  world.bannerSub = 'Garuda Senja vs Komodo Biru';
  setTimeout(() => {
    if (world.phase === 'play') {
      world.banner = '';
      world.bannerSub = '';
    }
  }, 1400);
}
