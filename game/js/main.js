// Granite Glow Curling Club — game flow.
// A four-end match, eight stones a side, against Skip Vessa. The team
// without the hammer throws first each end; the hammer team throws last.
// Losing an end earns the hammer for the next; a blank end keeps it put.

import {
  DIFFICULTIES, HOUSE, PHASE, PHYSICS, SHEET, STONES_PER_TEAM, TEAMS,
  TOTAL_ENDS, VIEW, clamp, makeSeededRandom,
} from './constants.js';
import {
  Stone, anyStoneMoving, resolveStoneCollisions, retireOutOfPlayStones,
  scoreEnd, stepStonePhysics,
} from './physics.js';
import { chooseAiShot, describeShotKind } from './ai.js';
import { SoundBank } from './audio.js';
import {
  drawAimGuide, drawBackdrop, drawBroom, drawBrushTrail, drawHelpOverlay,
  drawHud, drawMenuOverlay, drawPausedOverlay, drawScoreboardOverlay,
  drawSheet, drawStatusBar, drawStone,
} from './render.js';

const canvas = document.getElementById('ice');
const ctx = canvas.getContext('2d');
const srStatus = document.getElementById('sr-status');
const params = new URLSearchParams(location.search);
const demoScene = params.get('scene');
const demoSeed = Number(params.get('seed') || 7);

class CurlingMatch {
  constructor() {
    this.sound = new SoundBank();
    this.difficultyIndex = 0;
    this.random = Math.random;
    this.resetMatch();
    this.phase = PHASE.MENU;
    this.setMessage('Welcome to the club — press SPACE to play.');
  }

  get difficulty() {
    return DIFFICULTIES[this.difficultyIndex];
  }

  get drawWeight01() {
    return (PHYSICS.drawWeightSpeed - PHYSICS.minThrowSpeed)
      / (PHYSICS.maxThrowSpeed - PHYSICS.minThrowSpeed);
  }

  resetMatch() {
    this.scores = [0, 0];
    this.endScores = [];
    this.endNumber = 1;
    this.totalEnds = TOTAL_ENDS;
    this.hammerTeam = 0; // you start with the hammer; Vessa throws first
    this.startEnd();
  }

  startEnd() {
    this.stones = [];
    this.stonesLeft = [STONES_PER_TEAM, STONES_PER_TEAM];
    this.thrownCount = [0, 0];
    this.turnTeam = 1 - this.hammerTeam;
    this.activeStone = null;
    this.brushTrail = [];
    this.sweeping = false;
    this.sweepPhase = 0;
    this.power01 = 0;
    this.chargeDirection = 1;
    this.selectedSpin = 1;
    this.aimAngle = 0;
    this.aiTimer = 0;
    this.pendingAiShot = null;
    this.lastEndResult = null;
    this.beginTurn();
  }

  beginTurn() {
    this.power01 = 0;
    this.sweeping = false;
    if (this.stonesLeft[0] === 0 && this.stonesLeft[1] === 0) {
      this.finishEnd();
      return;
    }
    if (TEAMS[this.turnTeam].isHuman) {
      this.phase = PHASE.AIMING;
      this.setMessage(`Your stone ${this.thrownCount[0] + 1} of 8 — aim with the mouse, hold to charge.`);
    } else {
      this.phase = PHASE.AI_THINKING;
      this.aiTimer = 1.15;
      this.pendingAiShot = chooseAiShot({
        stones: this.stones,
        team: this.turnTeam,
        stonesLeft: this.stonesLeft[this.turnTeam],
        opponentStonesLeft: this.stonesLeft[1 - this.turnTeam],
        endNumber: this.endNumber,
        totalEnds: this.totalEnds,
        scoreDiff: this.scores[this.turnTeam] - this.scores[1 - this.turnTeam],
        hasHammer: this.hammerTeam === this.turnTeam,
        difficulty: this.difficulty,
        random: this.random,
      });
      this.setMessage(`Vessa calls the ${describeShotKind(this.pendingAiShot.kind)}: “${this.pendingAiShot.call}”`);
    }
  }

  setMessage(text) {
    this.message = text;
    if (srStatus) srStatus.textContent = text;
  }

  deliverStone(team, angle, speed, spin) {
    this.thrownCount[team] += 1;
    this.stonesLeft[team] -= 1;
    const stone = new Stone(team, this.thrownCount[team]);
    stone.launch(angle, speed, spin);
    this.stones.push(stone);
    this.activeStone = stone;
    this.brushTrail = [];
    this.phase = PHASE.SLIDING;
    this.sound.releaseWhoosh();
    const who = TEAMS[team].isHuman ? 'Away she goes' : 'Vessa delivers';
    this.setMessage(`${who} — hold mouse / Space to sweep!`);
  }

  throwHumanStone() {
    const speed = PHYSICS.minThrowSpeed
      + this.power01 * (PHYSICS.maxThrowSpeed - PHYSICS.minThrowSpeed);
    this.deliverStone(0, this.aimAngle, speed, this.selectedSpin);
    this.power01 = 0;
  }

  finishEnd() {
    const result = scoreEnd(this.stones);
    this.lastEndResult = result;
    const row = [0, 0];
    if (!result.blank) {
      row[result.scoringTeam] = result.points;
      this.scores[result.scoringTeam] += result.points;
      // The team scored upon takes the hammer next end.
      this.hammerTeam = 1 - result.scoringTeam;
      this.sound.scoreChime(result.points);
    }
    this.endScores[this.endNumber - 1] = row;
    this.phase = this.endNumber >= this.totalEnds ? PHASE.MATCH_OVER : PHASE.END_SCORED;
    this.activeStone = null;
    this.sweeping = false;
    if (this.phase === PHASE.MATCH_OVER) {
      const [ember, glacier] = this.scores;
      this.setMessage(ember === glacier
        ? `Match tied ${ember}–${glacier}. Honours even at the club.`
        : `${ember > glacier ? 'EMBER' : 'GLACIER'} takes the match ${Math.max(ember, glacier)}–${Math.min(ember, glacier)}!`);
    } else if (result.blank) {
      this.setMessage(`Blank end — no score, ${TEAMS[this.hammerTeam].name} keeps the hammer.`);
    } else {
      this.setMessage(
        `${TEAMS[result.scoringTeam].name} scores ${result.points} in end ${this.endNumber}. `
        + `Hammer to ${TEAMS[this.hammerTeam].name}.`,
      );
    }
  }

  advanceAfterScore() {
    if (this.phase === PHASE.MATCH_OVER) {
      this.resetMatch();
      this.phase = PHASE.AIMING;
      if (!TEAMS[this.turnTeam].isHuman) this.beginTurn();
      return;
    }
    this.endNumber += 1;
    this.startEnd();
  }

  update(dt) {
    if (this.phase === PHASE.CHARGING) {
      this.power01 += this.chargeDirection * dt * 0.85;
      if (this.power01 >= 1) { this.power01 = 1; this.chargeDirection = -1; }
      if (this.power01 <= 0) { this.power01 = 0; this.chargeDirection = 1; }
    }

    if (this.phase === PHASE.AI_THINKING) {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0 && this.pendingAiShot) {
        const shot = this.pendingAiShot;
        this.pendingAiShot = null;
        this.selectedSpin = shot.spin;
        // Decide once whether Vessa's sweepers commit, like a real end:
        // they work the last stretch of the stone's run, not the whole sheet.
        this.aiWillSweep = this.random() < shot.sweepPlan;
        this.deliverStone(this.turnTeam, shot.angle, shot.speed, shot.spin);
      }
    }

    if (this.phase === PHASE.SLIDING) {
      this.stepSliding(dt);
    }

    const fastest = this.stones.reduce((max, s) => Math.max(max, s.moving ? s.speed : 0), 0);
    this.sound.updateIce(fastest, this.sweeping && fastest > 0);
  }

  stepSliding(dt) {
    // Sub-step so fast stones cannot tunnel through each other.
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const subDt = dt / steps;
    let hardestImpact = 0;
    for (let step = 0; step < steps; step++) {
      for (const stone of this.stones) {
        const isActive = stone === this.activeStone;
        const aiSweeping = isActive && !TEAMS[stone.team].isHuman
          && this.aiWillSweep
          && stone.x > SHEET.farHogX - 200
          && stone.speed < 200;
        stepStonePhysics(stone, subDt, isActive && (this.sweeping || aiSweeping));
        if (isActive && (this.sweeping || aiSweeping) && stone.moving) {
          const last = this.brushTrail[this.brushTrail.length - 1];
          if (!last || Math.hypot(stone.x + 26 - last.x, stone.y - last.y) > 9) {
            this.brushTrail.push({ x: stone.x + 26, y: stone.y });
            if (this.brushTrail.length > 90) this.brushTrail.shift();
          }
          this.sweepPhase += subDt * 22;
          this.sweepingVisual = true;
        }
      }
      hardestImpact = Math.max(hardestImpact, resolveStoneCollisions(this.stones));
    }
    if (hardestImpact > 0) this.sound.graniteClick(hardestImpact);

    if (!anyStoneMoving(this.stones)) {
      const retired = retireOutOfPlayStones(this.stones, this.activeStone);
      const hogged = retired.find((entry) => entry.reason === 'hog-line');
      this.activeStone = null;
      this.sweeping = false;
      this.sweepingVisual = false;
      this.turnTeam = 1 - this.turnTeam;
      this.beginTurn();
      if (hogged && this.phase !== PHASE.END_SCORED && this.phase !== PHASE.MATCH_OVER) {
        this.setMessage(`Hog-line violation — that stone never crossed. ${this.message}`);
      }
    }
  }

  countingStoneSerials() {
    if (this.phase !== PHASE.END_SCORED && this.phase !== PHASE.MATCH_OVER) return new Set();
    const result = scoreEnd(this.stones);
    return new Set(result.countingStones.map((stone) => stone.serial));
  }

  draw(time) {
    drawBackdrop(ctx, time);
    drawSheet(ctx);
    drawBrushTrail(ctx, this.brushTrail);

    if (this.phase === PHASE.AIMING || this.phase === PHASE.CHARGING) {
      const previewPower = this.phase === PHASE.CHARGING ? this.power01 : this.drawWeight01;
      drawAimGuide(ctx, this.aimAngle, this.selectedSpin, previewPower);
      const ready = new Stone(0, this.thrownCount[0] + 1);
      ready.x = SHEET.hackX;
      ready.y = SHEET.centerY;
      ready.inPlay = true;
      drawStone(ctx, ready, true);
    }

    const counting = this.countingStoneSerials();
    const sorted = [...this.stones].sort((a, b) => a.y - b.y);
    for (const stone of sorted) {
      if (stone.inPlay) drawStone(ctx, stone, counting.has(stone.serial));
    }

    if (this.phase === PHASE.SLIDING && this.activeStone && this.activeStone.moving
      && (this.sweeping || this.sweepingVisual)) {
      drawBroom(
        ctx,
        this.activeStone.x + 34,
        this.activeStone.y,
        this.sweepPhase,
        this.activeStone.team,
      );
      ctx.save();
      ctx.fillStyle = 'rgba(255,209,102,0.95)';
      ctx.font = '800 15px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SWEEPING!', this.activeStone.x + 34, this.activeStone.y - 44);
      ctx.restore();
    }

    drawHud(ctx, this);
    drawStatusBar(ctx, this);

    if (this.phase === PHASE.MENU) drawMenuOverlay(ctx, this);
    if (this.phase === PHASE.END_SCORED) {
      const result = this.lastEndResult;
      drawScoreboardOverlay(
        ctx, this,
        result && result.blank ? `End ${this.endNumber} — blank` : `End ${this.endNumber} complete`,
        this.message,
      );
    }
    if (this.phase === PHASE.MATCH_OVER) {
      const [ember, glacier] = this.scores;
      drawScoreboardOverlay(
        ctx, this,
        ember === glacier ? 'Match tied' : `${ember > glacier ? 'EMBER' : 'GLACIER'} wins the match`,
        `Final score ${ember} – ${glacier} after ${this.totalEnds} ends`,
      );
    }
    if (this.showHelp) drawHelpOverlay(ctx);
    if (this.paused) drawPausedOverlay(ctx);
  }
}

const game = new CurlingMatch();
game.showHelp = false;
game.paused = false;
game.sweepingVisual = false;

// ---- deterministic demo scenes for screenshots (real game rendering) ----
function placeStone(team, number, x, y, rotation = 0) {
  const stone = new Stone(team, number);
  stone.x = x;
  stone.y = y;
  stone.rotation = rotation;
  stone.inPlay = true;
  game.stones.push(stone);
  return stone;
}

function seedBrushTrail(fromX, fromY, toX, toY, bend) {
  game.brushTrail = [];
  for (let i = 0; i <= 46; i++) {
    const t = i / 46;
    game.brushTrail.push({
      x: fromX + (toX - fromX) * t,
      y: fromY + (toY - fromY) * t + Math.sin(t * Math.PI) * bend,
    });
  }
}

function setupDemoScene(scene) {
  const random = makeSeededRandom(demoSeed);
  game.random = random;
  game.scores = [3, 2];
  game.endScores = [[2, 0], [0, 2], [1, 0]];
  game.endNumber = 3;
  game.hammerTeam = 0;
  game.stones = [];
  game.brushTrail = [];

  if (scene === 'cover') {
    // Mid-end: house crowded with both teams, a guard out front, and the
    // last Ember stone sliding in behind a fresh brush trail.
    game.turnTeam = 0;
    game.phase = PHASE.SLIDING;
    game.stonesLeft = [2, 2];
    game.thrownCount = [6, 6];
    placeStone(1, 5, HOUSE.x - 8, HOUSE.y - 34, 0.6);
    placeStone(0, 5, HOUSE.x + 26, HOUSE.y + 18, 2.1);
    placeStone(1, 6, HOUSE.x - 52, HOUSE.y + 40, 1.2);
    placeStone(0, 4, HOUSE.x + 58, HOUSE.y - 46, 2.8);
    placeStone(1, 4, HOUSE.x + 74, HOUSE.y + 52, 0.3);
    placeStone(0, 6, HOUSE.x - 30, HOUSE.y - 74, 1.9);
    placeStone(1, 3, SHEET.farHogX + 96, HOUSE.y - 12, 2.4); // guard
    const sliding = placeStone(0, 7, 806, HOUSE.y + 26, 1.1);
    sliding.vx = 210;
    sliding.vy = -14;
    sliding.spin = 1;
    game.activeStone = sliding;
    game.sweeping = true;
    game.sweepingVisual = true;
    game.sweepPhase = 2.2;
    seedBrushTrail(430, HOUSE.y + 52, 842, HOUSE.y + 24, 16);
    game.power01 = 0;
    game.setMessage('End 3 — Ember lying two, sweeping the draw in behind the guard!');
  } else if (scene === 'aim') {
    game.turnTeam = 0;
    game.phase = PHASE.CHARGING;
    game.stonesLeft = [5, 4];
    game.thrownCount = [3, 4];
    game.endNumber = 2;
    game.scores = [2, 0];
    game.endScores = [[2, 0]];
    game.hammerTeam = 1;
    placeStone(1, 4, HOUSE.x - 16, HOUSE.y + 22, 0.9);
    placeStone(0, 3, HOUSE.x + 40, HOUSE.y - 30, 2.2);
    placeStone(1, 3, SHEET.farHogX + 88, HOUSE.y + 8, 1.4);
    game.aimAngle = -0.028;
    game.selectedSpin = 1;
    game.power01 = 0.46;
    game.setMessage('Your stone 4 of 8 — charging… release at the DRAW mark to settle on the button.');
  } else if (scene === 'sweep') {
    game.turnTeam = 0;
    game.phase = PHASE.SLIDING;
    game.stonesLeft = [3, 3];
    game.thrownCount = [5, 5];
    placeStone(1, 5, HOUSE.x + 6, HOUSE.y - 20, 0.4);
    placeStone(0, 5, HOUSE.x - 44, HOUSE.y + 34, 2.6);
    placeStone(1, 4, HOUSE.x + 62, HOUSE.y + 30, 1.7);
    placeStone(0, 4, SHEET.farHogX + 70, HOUSE.y - 40, 0.8);
    const sliding = placeStone(0, 6, 690, HOUSE.y - 30, 1.3);
    sliding.vx = 235;
    sliding.vy = 9;
    sliding.spin = -1;
    game.activeStone = sliding;
    game.sweeping = true;
    game.sweepingVisual = true;
    game.sweepPhase = 4.0;
    seedBrushTrail(300, HOUSE.y + 6, 726, HOUSE.y - 30, -20);
    game.setMessage('Sweep! Sweep! — holding the line and stretching the draw to the four-foot.');
  } else if (scene === 'score') {
    game.turnTeam = 1;
    game.phase = PHASE.MATCH_OVER;
    game.endNumber = 4;
    game.scores = [5, 4];
    game.endScores = [[2, 0], [0, 2], [0, 2], [3, 0]];
    game.hammerTeam = 1;
    game.stonesLeft = [0, 0];
    game.thrownCount = [8, 8];
    placeStone(0, 8, HOUSE.x - 4, HOUSE.y + 6, 0.7);
    placeStone(0, 7, HOUSE.x + 34, HOUSE.y - 26, 2.0);
    placeStone(1, 8, HOUSE.x - 48, HOUSE.y - 40, 1.1);
    placeStone(1, 7, HOUSE.x + 58, HOUSE.y + 44, 2.9);
    placeStone(0, 6, HOUSE.x - 76, HOUSE.y + 30, 1.6);
    seedBrushTrail(520, HOUSE.y + 40, 1010, HOUSE.y + 8, 12);
    game.setMessage('EMBER takes the match 5–4 with three in the last end!');
  }
}

if (demoScene) setupDemoScene(demoScene);

// ---- input ----
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.width / rect.width),
    y: (event.clientY - rect.top) * (VIEW.height / rect.height),
  };
}

function updateAim(event) {
  const point = canvasPoint(event);
  const raw = Math.atan2(point.y - SHEET.centerY, Math.max(60, point.x - SHEET.hackX));
  game.aimAngle = clamp(raw, -0.24, 0.24);
}

function pressAction() {
  game.sound.unlock();
  if (game.paused || game.showHelp) return;
  if (game.phase === PHASE.MENU) {
    game.resetMatch();
    game.phase = TEAMS[game.turnTeam].isHuman ? PHASE.AIMING : PHASE.AI_THINKING;
    if (game.phase === PHASE.AI_THINKING) game.beginTurn();
    else game.setMessage('Your stone 1 of 8 — aim with the mouse, hold to charge.');
    return;
  }
  if (game.phase === PHASE.END_SCORED || game.phase === PHASE.MATCH_OVER) {
    game.advanceAfterScore();
    return;
  }
  if (game.phase === PHASE.AIMING) {
    game.phase = PHASE.CHARGING;
    game.power01 = 0;
    game.chargeDirection = 1;
    return;
  }
  if (game.phase === PHASE.SLIDING) game.sweeping = true;
}

function releaseAction() {
  if (game.phase === PHASE.CHARGING) game.throwHumanStone();
  if (game.phase === PHASE.SLIDING) game.sweeping = false;
}

canvas.addEventListener('pointermove', updateAim);
canvas.addEventListener('pointerdown', (event) => { updateAim(event); pressAction(); });
window.addEventListener('pointerup', releaseAction);

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'q') game.selectedSpin = -1;
  else if (key === 'e') game.selectedSpin = 1;
  else if (key === 'w') game.selectedSpin = 0;
  else if (key === 'h') game.showHelp = !game.showHelp;
  else if (key === 'p' || key === 'escape') game.paused = !game.paused;
  else if (key === 'm') {
    const muted = game.sound.toggleMute();
    game.setMessage(muted ? 'Sound off.' : 'Sound on.');
  } else if (key === 'r') {
    game.resetMatch();
    game.phase = PHASE.MENU;
    game.setMessage('New match racked up — press SPACE to play.');
  } else if (key === '1' || key === '2' || key === '3') {
    game.difficultyIndex = Number(key) - 1;
    game.setMessage(`Ice set to ${game.difficulty.label} — Vessa ${['plays a friendly club game', 'is sharper now', 'barely misses'][game.difficultyIndex]}.`);
  } else if (key === ' ' || key === 'enter') {
    event.preventDefault();
    if (!event.repeat) pressAction();
  } else if (key === 'arrowup' || key === 'arrowdown') {
    event.preventDefault();
    game.aimAngle = clamp(game.aimAngle + (key === 'arrowup' ? -0.004 : 0.004), -0.24, 0.24);
  }
});
window.addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') releaseAction();
});

// ---- main loop ----
let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!game.paused && !demoScene) game.update(dt);
  game.draw(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
canvas.focus();
