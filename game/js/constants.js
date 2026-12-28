// Granite Glow Curling Club — shared constants.
// One coordinate system everywhere: the 1280x480 canvas, sheet seen from above,
// hack on the left, house on the right. All distances are canvas pixels.

export const VIEW = { width: 1280, height: 480 };

export const SHEET = {
  left: 34,          // wooden boards, outer edge
  right: 1246,
  top: 66,
  bottom: 436,
  iceLeft: 52,       // playable ice inside the boards
  iceRight: 1228,
  iceTop: 82,
  iceBottom: 420,
  centerY: 251,
  hackX: 118,        // delivery hack
  nearHogX: 318,     // hog line near the hack
  farHogX: 862,      // a stone must fully cross this to stay in play
  teeX: 1058,        // tee line through the button
  backX: 1186,       // back line behind the house
};

export const HOUSE = {
  x: SHEET.teeX,
  y: SHEET.centerY,
  rings: [112, 80, 48, 19], // 12ft, 8ft, 4ft, button (compressed to fit)
};

export const STONE_RADIUS = 17;
export const STONES_PER_TEAM = 8;
export const TOTAL_ENDS = 4;

// Ice physics, tuned so a "draw weight" throw from the hack settles on the
// button: v^2 = 2 * friction * distance  ->  about 322 px/s for 940 px.
export const PHYSICS = {
  iceFriction: 55,        // px/s^2 of deceleration on unswept ice
  sweptFriction: 46,      // sweeping melts a film of water: stone runs farther
  curlStrength: 7.5,      // lateral px/s^2 at full curl as the stone slows
  sweptCurlFactor: 0.45,  // sweeping also holds the stone straighter
  restitution: 0.92,      // granite on granite is lively but not a billiard ball
  stopSpeed: 4,           // below this the stone is at rest
  minThrowSpeed: 190,     // weakest charged throw (a soft guard)
  maxThrowSpeed: 545,     // heaviest charged throw (a firm takeout)
  drawWeightSpeed: 322,   // reference: hack to button, unswept
};

export const TEAMS = [
  {
    id: 'ember',
    name: 'EMBER',
    skip: 'You',
    handle: '#e2483d',
    handleDark: '#9c241b',
    glow: 'rgba(255, 107, 84, 0.55)',
    isHuman: true,
  },
  {
    id: 'glacier',
    name: 'GLACIER',
    skip: 'Vessa',
    handle: '#2e9fd8',
    handleDark: '#16618a',
    glow: 'rgba(84, 190, 255, 0.55)',
    isHuman: false,
  },
];

export const DIFFICULTIES = [
  { id: 'club', label: 'Club', aimError: 0.016, powerError: 0.045 },
  { id: 'league', label: 'League', aimError: 0.009, powerError: 0.028 },
  { id: 'champion', label: 'Champion', aimError: 0.0045, powerError: 0.015 },
];

export const PHASE = {
  MENU: 'menu',
  AIMING: 'aiming',
  CHARGING: 'charging',
  SLIDING: 'sliding',
  AI_THINKING: 'ai-thinking',
  END_SCORED: 'end-scored',
  MATCH_OVER: 'match-over',
};

/** Deterministic little PRNG so ice texture and demo scenes never flicker. */
export function makeSeededRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function nextRandom() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

export function distanceBetween(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}
