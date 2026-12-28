// Granite Glow Curling Club — all drawing.
// Top-down sheet under a night sky: pebbled ice, painted house, granite
// stones with coloured handles, a visible brush trail while sweeping, and
// a HUD that always shows the end, the hammer, the score and stones left.

import {
  HOUSE, PHASE, PHYSICS, SHEET, STONE_RADIUS, TEAMS, VIEW, clamp, makeSeededRandom,
} from './constants.js';

// Pebbled-ice speckle, generated once from a fixed seed so it never shimmers.
const ICE_PEBBLES = (() => {
  const random = makeSeededRandom(20261228);
  const dots = [];
  for (let i = 0; i < 1500; i++) {
    dots.push({
      x: SHEET.iceLeft + random() * (SHEET.iceRight - SHEET.iceLeft),
      y: SHEET.iceTop + random() * (SHEET.iceBottom - SHEET.iceTop),
      r: 0.6 + random() * 1.5,
      a: 0.05 + random() * 0.16,
    });
  }
  return dots;
})();

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackdrop(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#0a1e33');
  sky.addColorStop(0.55, '#0d2a3d');
  sky.addColorStop(1, '#071423');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Slow aurora ribbons above the rink boards.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 32) {
      const y = 14 + band * 13 + Math.sin(x / 210 + time * 0.35 + band * 1.7) * 7;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = `rgba(${band === 1 ? '120,255,190' : '90,200,255'},${0.16 - band * 0.04})`;
    ctx.lineWidth = 9 - band * 2;
    ctx.stroke();
  }
}

export function drawSheet(ctx) {
  // Wooden boards around the ice.
  const wood = ctx.createLinearGradient(0, SHEET.top, 0, SHEET.bottom);
  wood.addColorStop(0, '#5a3d26');
  wood.addColorStop(0.5, '#6f4b2e');
  wood.addColorStop(1, '#4c331f');
  ctx.fillStyle = wood;
  roundRectPath(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // The ice itself, brighter toward the house.
  const ice = ctx.createLinearGradient(SHEET.iceLeft, 0, SHEET.iceRight, 0);
  ice.addColorStop(0, '#cfe6f2');
  ice.addColorStop(0.55, '#e3f1f8');
  ice.addColorStop(1, '#f2f9fc');
  ctx.fillStyle = ice;
  roundRectPath(ctx, SHEET.iceLeft, SHEET.iceTop, SHEET.iceRight - SHEET.iceLeft, SHEET.iceBottom - SHEET.iceTop, 8);
  ctx.fill();

  ctx.save();
  roundRectPath(ctx, SHEET.iceLeft, SHEET.iceTop, SHEET.iceRight - SHEET.iceLeft, SHEET.iceBottom - SHEET.iceTop, 8);
  ctx.clip();
  for (const dot of ICE_PEBBLES) {
    ctx.fillStyle = `rgba(255,255,255,${dot.a})`;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, dot.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Faint skate scuffs along the centre line.
  ctx.strokeStyle = 'rgba(140,175,200,0.18)';
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(SHEET.iceLeft, SHEET.centerY);
  ctx.lineTo(SHEET.iceRight, SHEET.centerY);
  ctx.stroke();

  // Free-guard zone tint between the far hog line and the house.
  ctx.fillStyle = 'rgba(70,150,210,0.10)';
  ctx.fillRect(SHEET.farHogX, SHEET.iceTop, HOUSE.x - HOUSE.rings[0] - SHEET.farHogX, SHEET.iceBottom - SHEET.iceTop);

  // Club crest watermark painted under the ice at centre sheet.
  ctx.save();
  ctx.translate(492, SHEET.centerY);
  ctx.strokeStyle = 'rgba(46,111,183,0.20)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(216,74,63,0.16)';
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(32,70,110,0.20)';
  ctx.font = `800 21px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('GRANITE', 0, -8);
  ctx.fillText('GLOW', 0, 18);
  ctx.font = `700 12px ${FONT}`;
  ctx.fillText('EST. TONIGHT', 0, 40);
  ctx.restore();

  // Distance ticks along the bottom of the sheet.
  ctx.fillStyle = 'rgba(25,60,95,0.45)';
  ctx.font = `700 10px ${FONT}`;
  ctx.textAlign = 'center';
  for (let x = 200; x <= 1100; x += 150) {
    ctx.fillRect(x, SHEET.iceBottom - 12, 2, 8);
    ctx.fillText(`${Math.round((x - SHEET.hackX) / 47)}m`, x, SHEET.iceBottom - 16);
  }
  ctx.restore();

  drawHouse(ctx);
  drawSheetLines(ctx);
  drawHack(ctx);

  // Rink-board lettering: our own club and its imaginary local sponsors.
  ctx.fillStyle = 'rgba(255,235,200,0.9)';
  ctx.font = `700 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    'PEBBLELIGHT ICE  ·  G R A N I T E   G L O W   C U R L I N G   C L U B  ·  BUTTON BAKERY  ·  NORTH PINE TIMBER',
    VIEW.width / 2, SHEET.bottom - 5,
  );
}

function drawHouse(ctx) {
  const ringColors = ['#2e6fb7', '#f4f9fc', '#d84a3f', '#f4f9fc'];
  HOUSE.rings.forEach((radius, i) => {
    ctx.beginPath();
    ctx.arc(HOUSE.x, HOUSE.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = ringColors[i];
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,80,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });
  // The button pin.
  ctx.beginPath();
  ctx.arc(HOUSE.x, HOUSE.y, 4, 0, Math.PI * 2);
  ctx.fillStyle = '#20303f';
  ctx.fill();
}

function drawSheetLines(ctx) {
  ctx.save();
  ctx.strokeStyle = 'rgba(30,70,110,0.55)';
  ctx.lineWidth = 2;
  const vertical = (x, dashed) => {
    ctx.setLineDash(dashed ? [7, 6] : []);
    ctx.beginPath();
    ctx.moveTo(x, SHEET.iceTop + 4);
    ctx.lineTo(x, SHEET.iceBottom - 4);
    ctx.stroke();
  };
  vertical(SHEET.nearHogX, false);
  vertical(SHEET.farHogX, false);
  vertical(SHEET.teeX, true);
  vertical(SHEET.backX, false);
  ctx.setLineDash([]);
  // Centre line.
  ctx.strokeStyle = 'rgba(30,70,110,0.4)';
  ctx.beginPath();
  ctx.moveTo(SHEET.iceLeft + 4, SHEET.centerY);
  ctx.lineTo(SHEET.iceRight - 4, SHEET.centerY);
  ctx.stroke();

  ctx.fillStyle = 'rgba(25,60,95,0.75)';
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.farHogX, SHEET.iceTop + 16);
  ctx.fillText('TEE', SHEET.teeX, SHEET.iceTop + 16);
  ctx.fillText('BACK LINE', SHEET.backX, SHEET.iceTop + 16);
  ctx.fillText('HACK', SHEET.hackX, SHEET.iceTop + 16);
  ctx.restore();
}

function drawHack(ctx) {
  ctx.save();
  ctx.fillStyle = '#33424f';
  roundRectPath(ctx, SHEET.hackX - 26, SHEET.centerY - 30, 16, 60, 4);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(SHEET.hackX - 24, SHEET.centerY - 4, 12, 8);
  ctx.restore();
}

/** One granite stone: shadow, polished body, coloured handle, number. */
export function drawStone(ctx, stone, highlighted) {
  const team = TEAMS[stone.team];
  ctx.save();
  ctx.translate(stone.x, stone.y);

  ctx.beginPath();
  ctx.ellipse(3, 5, STONE_RADIUS, STONE_RADIUS * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15,40,65,0.30)';
  ctx.fill();

  if (highlighted) {
    ctx.beginPath();
    ctx.arc(0, 0, STONE_RADIUS + 5, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,209,102,0.95)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const granite = ctx.createRadialGradient(-6, -7, 3, 0, 0, STONE_RADIUS);
  granite.addColorStop(0, '#8d99a6');
  granite.addColorStop(0.55, '#5d6a76');
  granite.addColorStop(1, '#39434d');
  ctx.beginPath();
  ctx.arc(0, 0, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = granite;
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,30,0.55)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Running band highlight.
  ctx.beginPath();
  ctx.arc(0, 0, STONE_RADIUS - 4, Math.PI * 0.9, Math.PI * 1.7);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Handle: a coloured grip across the top, rotating with the stone.
  ctx.rotate(stone.rotation);
  ctx.fillStyle = team.handleDark;
  roundRectPath(ctx, -11, -4.5, 22, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = team.handle;
  roundRectPath(ctx, -11, -4.5, 22, 6, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 4.6, 0, Math.PI * 2);
  ctx.fillStyle = '#f7fbff';
  ctx.fill();
  ctx.fillStyle = '#20303f';
  ctx.font = `800 8px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(stone.number), 0, 0.5);
  ctx.restore();
}

/** The polished streak a brush leaves on the ice in front of a stone. */
export function drawBrushTrail(ctx, trail) {
  if (trail.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1];
    const b = trail[i];
    const fade = i / trail.length;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = `rgba(255,255,255,${0.16 + fade * 0.5})`;
    ctx.lineWidth = 24 * fade + 5;
    ctx.stroke();
    // Brush bristle lines inside the streak.
    ctx.beginPath();
    ctx.moveTo(a.x, a.y - 6);
    ctx.lineTo(b.x, b.y - 6);
    ctx.moveTo(a.x, a.y + 6);
    ctx.lineTo(b.x, b.y + 6);
    ctx.strokeStyle = `rgba(120,190,230,${fade * 0.35})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** A broom working the ice just ahead of the sliding stone. */
export function drawBroom(ctx, x, y, sweepPhase, teamIndex) {
  const sway = Math.sin(sweepPhase) * 13;
  ctx.save();
  ctx.translate(x, y + sway);
  ctx.rotate(0.5 + Math.sin(sweepPhase) * 0.16);
  // Brush head.
  ctx.fillStyle = TEAMS[teamIndex].handle;
  roundRectPath(ctx, -7, -17, 14, 34, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = -14; i <= 14; i += 5) ctx.fillRect(-6, i, 12, 2);
  // Shaft angling away up-sheet.
  ctx.strokeStyle = '#7a5230';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-52, -40);
  ctx.stroke();
  ctx.restore();
}

/** Dotted aim line that bends with the chosen curl, plus the target ring. */
export function drawAimGuide(ctx, aimAngle, spin, power01) {
  const startX = SHEET.hackX + STONE_RADIUS + 6;
  const startY = SHEET.centerY;
  // The guide ends where the stone would actually stop, unswept:
  // stopping distance = v^2 / (2 * friction), so the DRAW mark ends
  // its dotted line right on the button.
  const throwSpeed = PHYSICS.minThrowSpeed
    + power01 * (PHYSICS.maxThrowSpeed - PHYSICS.minThrowSpeed);
  const reach = (throwSpeed * throwSpeed) / (2 * PHYSICS.iceFriction);
  ctx.save();
  for (let d = 0; d < reach; d += 26) {
    const bend = spin * 0.00005 * d * d;
    const x = startX + Math.cos(aimAngle) * d - Math.sin(aimAngle) * bend;
    const y = startY + Math.sin(aimAngle) * d + Math.cos(aimAngle) * bend;
    if (x > SHEET.iceRight - 8) break;
    const fade = 1 - d / (reach + 120);
    ctx.beginPath();
    ctx.arc(x, y, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,209,102,${0.25 + fade * 0.65})`;
    ctx.fill();
  }
  const endBend = spin * 0.00005 * reach * reach;
  const endX = startX + Math.cos(aimAngle) * reach - Math.sin(aimAngle) * endBend;
  const endY = startY + Math.sin(aimAngle) * reach + Math.cos(aimAngle) * endBend;
  ctx.beginPath();
  ctx.arc(clamp(endX, SHEET.iceLeft + 10, SHEET.iceRight - 10), clamp(endY, SHEET.iceTop + 10, SHEET.iceBottom - 10), 13, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,170,60,0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();
}

function drawTeamPlate(ctx, x, teamIndex, score, stonesLeft, hasHammer, isTurn) {
  const team = TEAMS[teamIndex];
  ctx.save();
  ctx.fillStyle = isTurn ? 'rgba(255,209,102,0.20)' : 'rgba(10,30,50,0.55)';
  roundRectPath(ctx, x, 8, 252, 50, 10);
  ctx.fill();
  ctx.strokeStyle = isTurn ? 'rgba(255,209,102,0.9)' : 'rgba(150,210,245,0.35)';
  ctx.lineWidth = isTurn ? 2.5 : 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x + 24, 33, 13, 0, Math.PI * 2);
  ctx.fillStyle = team.handle;
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = `800 11px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(team.name[0], x + 24, 34);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#f2f9ff';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillText(team.name, x + 46, 27);
  ctx.font = `600 10.5px ${FONT}`;
  ctx.fillStyle = hasHammer ? '#ffd166' : 'rgba(200,230,250,0.85)';
  const subLabel = team.isHuman ? 'your stones' : `skip ${team.skip}`;
  ctx.fillText(hasHammer ? `${subLabel}  ·  ⚒ hammer` : subLabel, x + 46, 46);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd166';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(String(score), x + 196, 35);

  // Stones still to throw, as little handles.
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(x + 210 + (i % 4) * 11, 24 + Math.floor(i / 4) * 15, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = i < stonesLeft ? team.handle : 'rgba(255,255,255,0.16)';
    ctx.fill();
  }

  ctx.restore();
}

/** Top HUD: both teams, score, hammer, stones left, and the end. */
export function drawHud(ctx, game) {
  drawTeamPlate(ctx, 34, 0, game.scores[0], game.stonesLeft[0],
    game.hammerTeam === 0, game.turnTeam === 0 && game.phase !== PHASE.MATCH_OVER);
  drawTeamPlate(ctx, VIEW.width - 34 - 252, 1, game.scores[1], game.stonesLeft[1],
    game.hammerTeam === 1, game.turnTeam === 1 && game.phase !== PHASE.MATCH_OVER);

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(10,30,50,0.55)';
  roundRectPath(ctx, VIEW.width / 2 - 118, 8, 236, 50, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,245,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#f2f9ff';
  ctx.font = `800 21px ${FONT}`;
  ctx.fillText(`END ${game.endNumber} / ${game.totalEnds}`, VIEW.width / 2, 31);
  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#ffd166';
  const hammerName = TEAMS[game.hammerTeam].name;
  ctx.fillText(`HAMMER: ${hammerName}  ·  ${game.difficulty.label} ice`, VIEW.width / 2, 49);
  ctx.restore();
}

/** Bottom strip: the skip's call / hint on the left, power + curl on the right. */
export function drawStatusBar(ctx, game) {
  ctx.save();
  ctx.fillStyle = 'rgba(6,20,36,0.88)';
  roundRectPath(ctx, 34, 442, VIEW.width - 68, 34, 9);
  ctx.fill();
  ctx.strokeStyle = 'rgba(150,210,245,0.30)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `700 15px ${FONT}`;
  if (ctx.measureText(game.message).width > 672) ctx.font = `700 12.5px ${FONT}`;
  ctx.fillText(game.message, 52, 460);

  // Curl selector.
  const curlX = 742;
  ctx.font = `800 12px ${FONT}`;
  ctx.fillStyle = 'rgba(200,230,250,0.9)';
  ctx.fillText('CURL', curlX, 460);
  const options = [
    { spin: -1, label: '◀ Q' },
    { spin: 0, label: 'straight' },
    { spin: 1, label: 'E ▶' },
  ];
  options.forEach((option, i) => {
    const x = curlX + 44 + i * 62;
    const active = game.selectedSpin === option.spin;
    ctx.fillStyle = active ? '#ffd166' : 'rgba(255,255,255,0.14)';
    roundRectPath(ctx, x, 449, 56, 20, 6);
    ctx.fill();
    ctx.fillStyle = active ? '#20303f' : '#cfe8f8';
    ctx.textAlign = 'center';
    ctx.font = `800 11px ${FONT}`;
    ctx.fillText(option.label, x + 28, 460);
  });

  // Power meter with a draw-weight marker.
  const meterX = 1112;
  const meterW = 118;
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(200,230,250,0.9)';
  ctx.font = `800 12px ${FONT}`;
  ctx.fillText('POWER', meterX - 52, 460);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRectPath(ctx, meterX, 451, meterW, 16, 6);
  ctx.fill();
  const power = clamp(game.power01, 0, 1);
  if (power > 0) {
    const grad = ctx.createLinearGradient(meterX, 0, meterX + meterW, 0);
    grad.addColorStop(0, '#57d9a3');
    grad.addColorStop(0.55, '#ffd166');
    grad.addColorStop(1, '#e2483d');
    ctx.fillStyle = grad;
    roundRectPath(ctx, meterX, 451, Math.max(10, meterW * power), 16, 6);
    ctx.fill();
  }
  const drawMark = meterX + meterW * game.drawWeight01;
  ctx.fillStyle = '#fff';
  ctx.fillRect(drawMark - 1, 449, 2, 20);
  ctx.font = `700 8px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('DRAW', drawMark, 473);
  ctx.restore();
}

function drawOverlayPanel(ctx, width, height) {
  const x = (VIEW.width - width) / 2;
  const y = (VIEW.height - height) / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(5,16,30,0.82)';
  roundRectPath(ctx, x, y, width, height, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  return { x, y, width, height };
}

export function drawMenuOverlay(ctx, game) {
  const panel = drawOverlayPanel(ctx, 620, 300);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText('GRANITE GLOW', VIEW.width / 2, panel.y + 58);
  ctx.fillStyle = '#f2f9ff';
  ctx.font = `700 19px ${FONT}`;
  ctx.fillText('C U R L I N G   C L U B', VIEW.width / 2, panel.y + 88);
  ctx.font = `600 15px ${FONT}`;
  ctx.fillStyle = '#cfe8f8';
  const lines = [
    'Four ends against Skip Vessa. Eight stones a side, hammer to the loser.',
    'Move the mouse to aim · hold and release to throw · Q / E sets the curl',
    'Hold mouse or Space while your stone slides to sweep it farther.',
    'Closest stone to the button scores — one point per counting stone.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, panel.y + 124 + i * 24));
  ctx.fillStyle = '#ffd166';
  ctx.font = `800 18px ${FONT}`;
  ctx.fillText(`Press SPACE or click to play  ·  1/2/3 ice: ${game.difficulty.label}`, VIEW.width / 2, panel.y + 252);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = 'rgba(200,230,250,0.8)';
  ctx.fillText('H help · P pause · R restart · M mute', VIEW.width / 2, panel.y + 278);
  ctx.restore();
}

export function drawHelpOverlay(ctx) {
  const panel = drawOverlayPanel(ctx, 660, 320);
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd166';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText('How to play', panel.x + 34, panel.y + 44);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = `600 15px ${FONT}`;
  const lines = [
    'Aim — move the mouse; the dotted line bends with your curl.',
    'Curl — Q curls up-sheet, E curls down-sheet, W is a dead handle.',
    'Throw — hold mouse / Space to charge power, release to deliver.',
    '       The white DRAW mark on the meter settles on the button.',
    'Sweep — hold mouse / Space while a stone slides: it runs farther',
    '       and straighter. Watch the brush trail polish the ice.',
    'Rules — a stone that stops short of the far hog line is removed.',
    '       Stones knocked past the back line or off the side are out.',
    '       Only the team closest to the button scores each end.',
    '       Blank end: no score, hammer stays where it is.',
    'Keys — 1/2/3 difficulty · P pause · R restart · M mute · H close help.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, panel.x + 34, panel.y + 78 + i * 22));
  ctx.restore();
}

export function drawScoreboardOverlay(ctx, game, heading, subheading) {
  const panel = drawOverlayPanel(ctx, 560, 300);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText(heading, VIEW.width / 2, panel.y + 48);
  ctx.fillStyle = '#cfe8f8';
  ctx.font = `600 15px ${FONT}`;
  ctx.fillText(subheading, VIEW.width / 2, panel.y + 76);

  // End-by-end table.
  const tableX = panel.x + 52;
  const colW = 58;
  ctx.font = `800 14px ${FONT}`;
  ctx.fillStyle = '#9fd3f2';
  ctx.fillText('END', tableX + 30, panel.y + 112);
  for (let end = 1; end <= game.totalEnds; end++) {
    ctx.fillText(String(end), tableX + 90 + (end - 1) * colW, panel.y + 112);
  }
  ctx.fillText('TOTAL', tableX + 90 + game.totalEnds * colW + 16, panel.y + 112);

  TEAMS.forEach((team, teamIndex) => {
    const rowY = panel.y + 146 + teamIndex * 40;
    ctx.beginPath();
    ctx.arc(tableX + 6, rowY - 5, 9, 0, Math.PI * 2);
    ctx.fillStyle = team.handle;
    ctx.fill();
    ctx.fillStyle = '#f2f9ff';
    ctx.font = `800 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(team.name, tableX + 20, rowY);
    ctx.textAlign = 'center';
    ctx.font = `700 17px ${FONT}`;
    for (let end = 0; end < game.totalEnds; end++) {
      const value = game.endScores[end] ? game.endScores[end][teamIndex] : null;
      ctx.fillStyle = value > 0 ? '#ffd166' : 'rgba(220,240,255,0.75)';
      ctx.fillText(value === null ? '·' : String(value), tableX + 90 + end * colW, rowY);
    }
    ctx.fillStyle = '#ffd166';
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText(String(game.scores[teamIndex]), tableX + 90 + game.totalEnds * colW + 16, rowY);
  });

  ctx.fillStyle = '#ffd166';
  ctx.font = `800 16px ${FONT}`;
  ctx.fillText(
    game.phase === PHASE.MATCH_OVER ? 'Press R or click for a new match' : 'Press SPACE or click for the next end',
    VIEW.width / 2, panel.y + 262,
  );
  ctx.restore();
}

export function drawPausedOverlay(ctx) {
  const panel = drawOverlayPanel(ctx, 340, 130);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText('PAUSED', VIEW.width / 2, panel.y + 56);
  ctx.fillStyle = '#cfe8f8';
  ctx.font = `600 14px ${FONT}`;
  ctx.fillText('Press P to keep curling', VIEW.width / 2, panel.y + 90);
  ctx.restore();
}
