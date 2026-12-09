// ABYSSAL pinball — table geometry + pseudo-3D projection (REVISI 9 Des 08:20).
// Physics lives in flat table-local coordinates (480 x 464, origin top-left)
// so it stays stable and tunnel-proof. The renderer projects every point
// through project() into a tilted trapezoid that fills the 1280x480 frame:
// the table's top edge is narrower than its bottom edge, like a real cabinet
// seen from the player's side. HUD is a thin bar on top; small rule panels
// sit left and right of the table; a stats footer runs along the bottom.
export const VIEW_W = 1280;
export const VIEW_H = 480;
export const TABLE_W = 480;
export const TABLE_H = 464;
export const BALL_R = 9;
export const HUD_H = 46;
export const FOOTER_H = 20;
export const TABLE_TOP = 52;                 // screen y of the table's top edge
export const TABLE_BOTTOM = 456;             // screen y of the table's bottom edge
export const TABLE_CX = 640;                 // screen x of the table centre
const TOP_HALF = 310;                        // half-width of table top edge (screen px)
const BOT_HALF = 435;                        // half-width of table bottom edge (screen px)

// Table-local (x, y) -> screen (x, y). Scale grows toward the viewer.
export function project(x, y) {
  const t = Math.max(0, Math.min(1, y / TABLE_H));
  const half = TOP_HALF + (BOT_HALF - TOP_HALF) * t;
  const sx = TABLE_CX + ((x - TABLE_W / 2) / (TABLE_W / 2)) * half;
  const sy = TABLE_TOP + t * (TABLE_BOTTOM - TABLE_TOP);
  return { x: sx, y: sy, s: half / (TABLE_W / 2) };
}
// Horizontal screen scale at a table y (for radii and line widths).
export function scaleAt(y) {
  const t = Math.max(0, Math.min(1, y / TABLE_H));
  return (TOP_HALF + (BOT_HALF - TOP_HALF) * t) / (TABLE_W / 2);
}

// Wall segments: {x1,y1,x2,y2} table-local. Gothic arch top, straight sides,
// plunger lane on the right, outlane guides at the bottom.
export function buildWalls() {
  const W = TABLE_W, H = TABLE_H, L = 34; // plunger lane width
  const walls = [];
  const seg = (x1, y1, x2, y2) => walls.push({ x1, y1, x2, y2 });
  seg(6, 210, 6, 96);
  const cx = W / 2 - L / 2, cy = 96, r = W / 2 - L / 2 - 6;
  for (let i = 0; i < 10; i++) {
    const a0 = Math.PI + (i / 10) * Math.PI;
    const a1 = Math.PI + ((i + 1) / 10) * Math.PI;
    seg(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r * 0.62,
        cx + Math.cos(a1) * r, cy + Math.sin(a1) * r * 0.62);
  }
  seg(W - L - 6, 96, W - L - 6, 60);
  seg(W - 6, 60, W - 6, H - 6);            // plunger lane outer wall
  seg(W - L - 6, 120, W - L - 6, 330);     // plunger lane divider (top gap y<120 is the exit)
  seg(W - L - 6, 330, W - L - 40, 360);    // lane exit flap
  seg(6, 210, 6, 380);
  seg(6, 380, 52, 412);                    // left outlane outer guide
  seg(W - L - 6, 380, W - L - 52, 412);    // right outlane outer guide
  return walls;
}

export function buildRails() {
  return [
    { x1: 52, y1: 412, x2: 96, y2: 428 },        // left inlane divider
    { x1: 394, y1: 412, x2: 350, y2: 428 },      // right inlane divider
    { x1: 96, y1: 428, x2: 150, y2: 442 },       // left flipper approach
    { x1: 350, y1: 428, x2: 296, y2: 442 },      // right flipper approach
  ];
}

// The 12 named shots of the game (footer + Ritual Book count on these).
export const NAMED_SHOTS = [
  { key: 'red', name: 'Red Rune', points: 500 },
  { key: 'blue', name: 'Blue Rune', points: 500 },
  { key: 'gold', name: 'Golden Rune', points: 1500 },
  { key: 'eye', name: 'Gargoyle Eye', points: 750 },
  { key: 'gate', name: 'Abyss Gate', points: 1000 },
  { key: 'altar', name: 'Soul Altar', points: 2000 },
  { key: 'ramp', name: 'Dragon Ramp', points: 2500 },
  { key: 'spinner', name: 'Spinner', points: 300 },
  { key: 'drop', name: 'Drop Bank', points: 1200 },
  { key: 'orbitL', name: 'Left Orbit', points: 400 },
  { key: 'orbitR', name: 'Right Orbit', points: 400 },
  { key: 'portal', name: 'Boss Portal', points: 5000 },
];

export const FEATURES = {
  bumpers: [
    { x: 150, y: 118, r: 26, key: 'b1' },
    { x: 240, y: 88, r: 26, key: 'b2' },
    { x: 330, y: 118, r: 26, key: 'b3' },
  ],
  spinner: { x: 240, y: 178, r: 16 },
  rampEntry: { x: 44, y: 250, r: 20 },
  rampExit: { x: 396, y: 150 },
  soulTargets: [
    { x: 84, y: 212, r: 15, key: 'red', name: 'Red Rune', points: 500 },
    { x: 150, y: 196, r: 15, key: 'blue', name: 'Blue Rune', points: 500 },
    { x: 222, y: 194, r: 15, key: 'gold', name: 'Golden Rune', points: 1500 },
    { x: 52, y: 300, r: 15, key: 'eye', name: 'Gargoyle Eye', points: 750 },
    { x: 428, y: 300, r: 15, key: 'gate', name: 'Abyss Gate', points: 1000 },
    { x: 384, y: 208, r: 15, key: 'altar', name: 'Soul Altar', points: 2000 },
  ],
  dropTargets: [
    { x: 84, y: 262, w: 26, h: 12, key: 'd1' },
    { x: 116, y: 262, w: 26, h: 12, key: 'd2' },
    { x: 148, y: 262, w: 26, h: 12, key: 'd3' },
  ],
  portal: { x: 240, y: 300, r: 34 },
  slings: [
    { x: 96, y: 372, w: 62, h: 34, side: 'left' },
    { x: 384, y: 372, w: 62, h: 34, side: 'right' },
  ],
  flippers: {
    left: { x: 168, y: 438, len: 72 },
    right: { x: 312, y: 438, len: 72 },
  },
  drainY: 462,
  plunger: { x: TABLE_W - 17, y: 430 },
};
