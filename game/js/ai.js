// Granite Glow Curling Club — the opposing skip.
// Skip Vessa reads the house the way a club skip does: take out the stone
// that is beating her, draw to the button when the house is hers or empty,
// guard a counting stone late in the end, and freeze when she cannot hit.
// Every call returns an aim angle, a throw speed, a handle (curl) and the
// words she shouts, so the player can learn from watching her.

import { HOUSE, PHYSICS, SHEET, STONE_RADIUS, clamp } from './constants.js';
import { scoreEnd, shotStoneFor } from './physics.js';

/** Speed that carries a stone `distance` px and stops there, unswept. */
export function speedToReach(distance, extraRun = 0) {
  return Math.sqrt(2 * PHYSICS.iceFriction * Math.max(40, distance + extraRun));
}

function angleFromHackTo(x, y) {
  return Math.atan2(y - SHEET.centerY, x - SHEET.hackX);
}

function withHumanError(shot, difficulty, random) {
  const gauss = () => (random() + random() + random() - 1.5) / 1.5; // -1..1, centred
  return {
    ...shot,
    angle: shot.angle + gauss() * difficulty.aimError,
    speed: clamp(
      shot.speed * (1 + gauss() * difficulty.powerError),
      PHYSICS.minThrowSpeed,
      PHYSICS.maxThrowSpeed,
    ),
  };
}

/**
 * Choose the AI's next shot.
 * context: { stones, team, stonesLeft, opponentStonesLeft, endNumber,
 *            totalEnds, scoreDiff, hasHammer, difficulty, random }
 */
export function chooseAiShot(context) {
  const {
    stones, team, stonesLeft, endNumber, totalEnds,
    scoreDiff, hasHammer, difficulty, random,
  } = context;
  const opponent = 1 - team;
  const standing = scoreEnd(stones);
  const opponentShot = shotStoneFor(stones, opponent);
  const myShot = shotStoneFor(stones, team);
  const lastStone = stonesLeft === 1;
  const lateEnd = stonesLeft <= 3;

  let shot;

  if (opponentShot && standing.scoringTeam === opponent && (lateEnd || standing.points >= 2)) {
    // Takeout: hit the counting stone full enough to remove it and stay.
    const target = opponentShot;
    const distance = Math.hypot(target.x - SHEET.hackX, target.y - SHEET.centerY);
    shot = {
      kind: 'takeout',
      call: 'Hit and stay — take that red one out!',
      angle: angleFromHackTo(target.x, target.y),
      speed: speedToReach(distance, 150),
      spin: target.y < SHEET.centerY ? 1 : -1,
      sweepPlan: 0.25,
    };
  } else if (myShot && standing.scoringTeam === team && lateEnd && !lastStone) {
    // Guard: park a stone on the centre line in front of the house.
    const guardX = SHEET.farHogX + 70 + random() * 30;
    const guardY = SHEET.centerY + (myShot.y - SHEET.centerY) * 0.45;
    shot = {
      kind: 'guard',
      call: 'Guard it up — nothing gets through.',
      angle: angleFromHackTo(guardX, guardY),
      speed: speedToReach(guardX - SHEET.hackX),
      spin: guardY < SHEET.centerY ? 1 : -1,
      sweepPlan: 0.5,
    };
  } else if (opponentShot && standing.scoringTeam === opponent && !lateEnd) {
    // Freeze / draw around: settle right against the counting stone.
    const targetX = opponentShot.x - STONE_RADIUS * 2 - 4;
    const targetY = opponentShot.y + (opponentShot.y < SHEET.centerY ? 10 : -10);
    shot = {
      kind: 'freeze',
      call: 'Freeze to it. Soft weight, all the way.',
      angle: angleFromHackTo(targetX, targetY),
      speed: speedToReach(Math.hypot(targetX - SHEET.hackX, targetY - SHEET.centerY)),
      spin: targetY < SHEET.centerY ? 1 : -1,
      sweepPlan: 0.85,
    };
  } else {
    // Draw: to the button, or split the house when chasing a big end
    // with the hammer in the last end.
    const chasing = endNumber === totalEnds && scoreDiff < 0 && hasHammer;
    const offsetY = chasing ? (random() < 0.5 ? -44 : 44) : (random() - 0.5) * 26;
    const targetX = HOUSE.x + (random() - 0.5) * 22;
    const targetY = HOUSE.y + offsetY;
    shot = {
      kind: 'draw',
      call: lastStone && hasHammer
        ? 'Hammer stone. Draw for the point!'
        : 'Draw to the four-foot, nice and quiet.',
      angle: angleFromHackTo(targetX, targetY),
      speed: speedToReach(Math.hypot(targetX - SHEET.hackX, targetY - SHEET.centerY)),
      spin: offsetY < 0 ? 1 : -1,
      sweepPlan: 0.8,
    };
  }

  return withHumanError(shot, difficulty, random);
}

/** Plain-language label for the shot the AI just called, shown in the HUD. */
export function describeShotKind(kind) {
  return {
    draw: 'Draw',
    takeout: 'Takeout',
    guard: 'Guard',
    freeze: 'Freeze',
  }[kind] || 'Shot';
}
