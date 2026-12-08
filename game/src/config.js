// Sepak Bola Senja — configuration: pitch, teams, match rules and speeds.
// One clear job: every number the game balances lives here, nowhere else.
export const PITCH = { w: 960, h: 600, margin: 46 };
export const GOAL = { mouth: 150, depth: 26 };
export const MATCH_SECONDS = 90;
export const TEAMS = {
  home: { name: 'Garuda Senja', short: 'GRD', color: '#ff7a1a', dark: '#b34d00', trim: '#ffffff' },
  away: { name: 'Komodo Biru', short: 'KMD', color: '#1a7aff', dark: '#0057c8', trim: '#ffffff' },
};
export const SPEEDS = {
  walk: 178,
  sprint: 282,
  ballKick: 540,
  pass: 400,
  shoot: 560,
  aiShootRange: 250,
};
export const STAMINA = { max: 100, drainPerSec: 32, regenPerSec: 16 };
export const BALL = { radius: 9, friction: 0.55, stopSpeed: 12 };
export const PLAYER = { radius: 15, stealRange: 17, stealCooldown: 1.2, pickupRange: 15 };
