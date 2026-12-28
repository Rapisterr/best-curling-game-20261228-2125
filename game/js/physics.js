// Granite Glow Curling Club — stone physics and end scoring.
// Friction slows the stone, spin curls it sideways (more as it slows, the way
// real granite behaves), sweeping cuts both, and stone-on-stone collisions
// transfer momentum so takeouts, raises and freezes all work.

import { HOUSE, PHYSICS, SHEET, STONE_RADIUS, distanceBetween } from './constants.js';

let nextStoneSerial = 1;

export class Stone {
  constructor(teamIndex, number) {
    this.serial = nextStoneSerial++;
    this.team = teamIndex;
    this.number = number; // 1..8, painted on the handle
    this.x = SHEET.hackX;
    this.y = SHEET.centerY;
    this.vx = 0;
    this.vy = 0;
    this.spin = 0; // -1 curls up-sheet, +1 curls down-sheet, 0 is a dead handle
    this.rotation = 0;
    this.inPlay = false;
    this.touchedStone = false;
    this.swept = false;
  }

  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  get moving() {
    return this.inPlay && this.speed > PHYSICS.stopSpeed;
  }

  distanceToButton() {
    return distanceBetween(this.x, this.y, HOUSE.x, HOUSE.y);
  }

  /** A stone counts in the house when any part of it touches the 12-foot ring. */
  isInHouse() {
    return this.inPlay && this.distanceToButton() <= HOUSE.rings[0] + STONE_RADIUS - 2;
  }

  launch(angle, speed, spin) {
    this.x = SHEET.hackX;
    this.y = SHEET.centerY;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.spin = spin;
    this.inPlay = true;
    this.touchedStone = false;
  }
}

/**
 * Advance one stone by dt seconds.
 * `sweeping` is true while a brush is working the ice right in front of it.
 */
export function stepStonePhysics(stone, dt, sweeping) {
  if (!stone.moving) return;
  const speed = stone.speed;
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;

  // Curl: lateral acceleration grows as the stone slows and the running
  // band grips. Sweeping warms the ice and holds the line straighter.
  const slowFactor = Math.max(0, 1 - speed / 420);
  const curlAccel = stone.spin * PHYSICS.curlStrength * (0.25 + slowFactor)
    * (sweeping ? PHYSICS.sweptCurlFactor : 1);
  stone.vx += -uy * curlAccel * dt;
  stone.vy += ux * curlAccel * dt;

  // Friction opposes travel; a swept path is slicker, so the stone runs on.
  const friction = sweeping ? PHYSICS.sweptFriction : PHYSICS.iceFriction;
  const newSpeed = Math.max(0, stone.speed - friction * dt);
  if (newSpeed <= PHYSICS.stopSpeed) {
    stone.vx = 0;
    stone.vy = 0;
  } else {
    const scale = newSpeed / stone.speed;
    stone.vx *= scale;
    stone.vy *= scale;
  }

  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.rotation += (stone.spin * 0.9 + 0.25) * dt * Math.min(1, speed / 160);
  stone.swept = sweeping;
}

/**
 * Resolve every overlapping pair as an equal-mass elastic collision.
 * Returns the hardest impact speed (for the granite click volume).
 */
export function resolveStoneCollisions(stones) {
  let hardestImpact = 0;
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i];
      const b = stones[j];
      if (!a.inPlay || !b.inPlay) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const minDist = STONE_RADIUS * 2;
      if (dist === 0 || dist >= minDist) continue;

      const nx = dx / dist;
      const ny = dy / dist;
      // Separate the overlap so stones never sit inside each other.
      const push = (minDist - dist) / 2;
      a.x -= nx * push;
      a.y -= ny * push;
      b.x += nx * push;
      b.y += ny * push;

      const relativeSpeed = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (relativeSpeed <= 0) continue;
      const impulse = relativeSpeed * PHYSICS.restitution;
      a.vx -= impulse * nx;
      a.vy -= impulse * ny;
      b.vx += impulse * nx;
      b.vy += impulse * ny;
      a.touchedStone = true;
      b.touchedStone = true;
      hardestImpact = Math.max(hardestImpact, relativeSpeed);
    }
  }
  return hardestImpact;
}

/** Remove stones that left the sheet or broke the hog-line rule. */
export function retireOutOfPlayStones(stones, thrownStone) {
  const retired = [];
  for (const stone of stones) {
    if (!stone.inPlay || stone.moving) continue;
    const beyondBack = stone.x - STONE_RADIUS > SHEET.backX;
    const offSide = stone.y - STONE_RADIUS < SHEET.iceTop
      || stone.y + STONE_RADIUS > SHEET.iceBottom;
    const shortOfHog = stone === thrownStone && !stone.touchedStone
      && stone.x + STONE_RADIUS < SHEET.farHogX;
    if (beyondBack || offSide || shortOfHog) {
      stone.inPlay = false;
      stone.vx = 0;
      stone.vy = 0;
      retired.push({ stone, reason: shortOfHog ? 'hog-line' : 'out' });
    }
  }
  return retired;
}

export function anyStoneMoving(stones) {
  return stones.some((stone) => stone.moving);
}

/**
 * Score a finished end: only the team with the stone closest to the button
 * scores, one point per stone closer than the opponent's best.
 * A blank end (nobody in the house) scores nothing and the hammer stays.
 */
export function scoreEnd(stones) {
  const inHouse = stones
    .filter((stone) => stone.isInHouse())
    .sort((a, b) => a.distanceToButton() - b.distanceToButton());
  if (inHouse.length === 0) {
    return { scoringTeam: -1, points: 0, countingStones: [], blank: true };
  }
  const scoringTeam = inHouse[0].team;
  const countingStones = [];
  for (const stone of inHouse) {
    if (stone.team !== scoringTeam) break;
    countingStones.push(stone);
  }
  return { scoringTeam, points: countingStones.length, countingStones, blank: false };
}

/** The stone currently counting for `team` (closest to the button), or null. */
export function shotStoneFor(stones, team) {
  let best = null;
  for (const stone of stones) {
    if (!stone.isInHouse() || stone.team !== team) continue;
    if (!best || stone.distanceToButton() < best.distanceToButton()) best = stone;
  }
  return best;
}
