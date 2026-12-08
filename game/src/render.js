// Sepak Bola Senja — render: everything the player sees, drawn on one canvas.
// One clear job: pitch, crowd, players, ball, particles and the scoreboard.
import { PITCH, GOAL, TEAMS } from './config.js';

function clockText(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function drawWorld(ctx, world, me) {
  drawPitch(ctx);
  drawCrowd(ctx, world);
  drawGoals(ctx);
  drawPlayers(ctx, world, me);
  drawBall(ctx, world);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  if (world.phase === 'menu') drawMenu(ctx);
  if (world.phase === 'fulltime') drawFullTime(ctx, world);
  if (world.banner) drawBanner(ctx, world);
}

function drawPitch(ctx) {
  // Striped grass.
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3da33d' : '#359235';
    ctx.fillRect(PITCH.margin + (i * (PITCH.w - 2 * PITCH.margin)) / 10, PITCH.margin, (PITCH.w - 2 * PITCH.margin) / 10 + 1, PITCH.h - 2 * PITCH.margin);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.margin, PITCH.margin, PITCH.w - 2 * PITCH.margin, PITCH.h - 2 * PITCH.margin);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.w / 2, PITCH.margin);
  ctx.lineTo(PITCH.w / 2, PITCH.h - PITCH.margin);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.w / 2, PITCH.h / 2, 70, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH.w / 2, PITCH.h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and goal areas, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.margin : PITCH.w - PITCH.margin;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 130), PITCH.h / 2 - 130, 130, 260);
    ctx.strokeRect(Math.min(x0, x0 + dir * 56), PITCH.h / 2 - 70, 56, 140);
    ctx.beginPath();
    ctx.arc(x0 + dir * 96, PITCH.h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy] of [
    [PITCH.margin, PITCH.margin],
    [PITCH.w - PITCH.margin, PITCH.margin],
    [PITCH.margin, PITCH.h - PITCH.margin],
    [PITCH.w - PITCH.margin, PITCH.h - PITCH.margin],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const x = side === 0 ? PITCH.margin : PITCH.w - PITCH.margin;
    const dir = side === 0 ? -1 : 1;
    // Net.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(x, x + dir * GOAL.depth), PITCH.h / 2 - GOAL.mouth / 2, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + dir * (GOAL.depth * i) / 4, PITCH.h / 2 - GOAL.mouth / 2);
      ctx.lineTo(x + dir * (GOAL.depth * i) / 4, PITCH.h / 2 + GOAL.mouth / 2);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x, PITCH.h / 2 - GOAL.mouth / 2);
    ctx.lineTo(x, PITCH.h / 2 + GOAL.mouth / 2);
    ctx.stroke();
  }
}

function drawCrowd(ctx, world) {
  for (const fan of world.crowd) {
    const jump = world.excitement * Math.abs(Math.sin(world.time * 9 + fan.phase)) * 7;
    ctx.fillStyle = fan.color;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - jump, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPlayers(ctx, world, me) {
  for (const p of world.players) {
    const team = TEAMS[p.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x + 2, p.y + 12, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player ring.
    if (me && p === me) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 20, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Kit.
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    // Stamina bar over the controlled player.
    if (me && p === me) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(p.x - 18, p.y - 30, 36, 6);
      ctx.fillStyle = p.stamina > 30 ? '#7dff5e' : '#ff5d5d';
      ctx.fillRect(p.x - 17, p.y - 29, 34 * (p.stamina / 100), 4);
    }
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(b.x + 2, b.y + 6, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, b.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(b.x - 2, b.y - 2, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life));
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Scoreboard bar.
  ctx.fillStyle = 'rgba(10,14,10,0.88)';
  ctx.fillRect(0, 0, PITCH.w, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${TEAMS.home.short}  ${world.score.home}  —  ${world.score.away}  ${TEAMS.away.short}`, PITCH.w / 2, 14);
  ctx.font = '15px sans-serif';
  ctx.fillText(`⏱ ${clockText(world.clock)}`, PITCH.w / 2, 31);
  ctx.textAlign = 'left';
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('Garuda Senja (kamu)', 14, 20);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9ecbff';
  ctx.fillText('Komodo Biru', PITCH.w - 14, 20);
}

function drawBanner(ctx, world) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, PITCH.h / 2 - 52, PITCH.w, 104);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 46px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(world.banner, PITCH.w / 2, PITCH.h / 2 - 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px sans-serif';
  ctx.fillText(world.bannerSub, PITCH.w / 2, PITCH.h / 2 + 26);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,12,8,0.88)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
}

function drawMenu(ctx) {
  panel(ctx, PITCH.w / 2 - 300, 130, 600, 330);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('SEPAK BOLA SENJA', PITCH.w / 2, 185);
  ctx.fillStyle = '#ffffff';
  ctx.font = '19px sans-serif';
  ctx.fillText('Garuda Senja vs Komodo Biru  ·  4 lawan 4  ·  90 detik', PITCH.w / 2, 225);
  ctx.font = '16px sans-serif';
  ctx.fillText('Gerak: WASD / panah  ·  Lari: Shift (stamina)', PITCH.w / 2, 262);
  ctx.fillText('Tembak: Spasi  ·  Umpan: X  ·  Klik: umpan / tendang ke titik itu', PITCH.w / 2, 288);
  ctx.fillText('Jeda: P  ·  Kamu mengendalikan penyerang terdekat bola', PITCH.w / 2, 314);
  ctx.fillStyle = '#7dff5e';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('Klik atau tekan Enter untuk kick-off', PITCH.w / 2, 360);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px sans-serif';
  ctx.fillText('Skor tertinggi: cetak gol sebanyak-banyaknya sebelum peluit akhir.', PITCH.w / 2, 410);
  ctx.fillText('Skor: gol + stamina yang terjaga = serangan yang rapi.', PITCH.w / 2, 432);
}

function drawFullTime(ctx, world) {
  panel(ctx, PITCH.w / 2 - 280, 150, 560, 290);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 36px sans-serif';
  ctx.fillText('PELUIT AKHIR', PITCH.w / 2, 205);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(`Garuda Senja ${world.score.home} — ${world.score.away} Komodo Biru`, PITCH.w / 2, 258);
  ctx.font = '21px sans-serif';
  const line =
    world.winner === 'Seri'
      ? 'Hasil imbang — ulangi dan menangkan!'
      : `${world.winner} memenangkan pertandingan!`;
  ctx.fillText(line, PITCH.w / 2, 300);
  ctx.fillStyle = '#7dff5e';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Tekan R atau klik untuk main lagi', PITCH.w / 2, 350);
  ctx.fillStyle = '#ffffff';
  ctx.font = '14px sans-serif';
  ctx.fillText('Terima kasih sudah bermain Sepak Bola Senja.', PITCH.w / 2, 398);
}
