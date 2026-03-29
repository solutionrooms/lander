import type { Ship, Triangle, LandingPad, GamePhase } from './types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';

/** Background color per Creative Vision spec */
const BG_COLOR = '#0A0A12';

/** Ship colors */
const SHIP_COLOR = '#E8E8F0';
const SHIP_CRASH_COLOR = '#FF1744';

/** Obstacle color */
const OBSTACLE_COLOR = '#00BCD4';

/** Pad color */
const PAD_COLOR = '#00E676';

export function clearScreen(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
}

export function drawTriangles(ctx: CanvasRenderingContext2D, triangles: Triangle[]): void {
  ctx.save();
  ctx.shadowColor = OBSTACLE_COLOR;
  ctx.shadowBlur = 3;
  // Retro-vector style: outline only, with subtle dark fill for depth
  ctx.fillStyle = 'rgba(0, 188, 212, 0.08)';
  ctx.strokeStyle = OBSTACLE_COLOR;
  ctx.lineWidth = 1;
  for (const tri of triangles) {
    ctx.beginPath();
    ctx.moveTo(tri.a.x, tri.a.y);
    ctx.lineTo(tri.b.x, tri.b.y);
    ctx.lineTo(tri.c.x, tri.c.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function drawLandingPad(
  ctx: CanvasRenderingContext2D,
  pad: LandingPad,
  time: number,
): void {
  ctx.save();

  // Pad body with glow
  ctx.shadowColor = PAD_COLOR;
  ctx.shadowBlur = 4;
  ctx.fillStyle = PAD_COLOR;
  ctx.fillRect(pad.x, pad.y, pad.width, pad.height);

  // Beacon markers at pad edges — pulse brightness
  const pulse = 0.6 + 0.4 * Math.sin(time * 3);
  ctx.shadowBlur = 6 * pulse;
  ctx.globalAlpha = 0.5 + 0.5 * pulse;
  ctx.fillRect(pad.x - 2, pad.y - 8, 4, 8);
  ctx.fillRect(pad.x + pad.width - 2, pad.y - 8, 4, 8);

  ctx.restore();
}

export function drawShip(
  ctx: CanvasRenderingContext2D,
  ship: Ship,
  alpha: number,
  phase?: GamePhase,
  time?: number,
): void {
  const x = ship.prevPos.x + (ship.pos.x - ship.prevPos.x) * alpha;
  const y = ship.prevPos.y + (ship.pos.y - ship.prevPos.y) * alpha;

  ctx.save();

  // Crash visual: flicker/strobe between white and red
  const isCrashed = phase === 'crashed';
  let shipColor = SHIP_COLOR;
  if (isCrashed && time !== undefined) {
    // Fast strobe at ~8Hz
    const strobe = Math.sin(time * 8 * Math.PI * 2);
    shipColor = strobe > 0 ? SHIP_CRASH_COLOR : SHIP_COLOR;
    ctx.globalAlpha = 0.5 + 0.3 * Math.abs(strobe);
  }

  // Ship body glow
  ctx.shadowColor = shipColor;
  ctx.shadowBlur = 4;
  ctx.strokeStyle = shipColor;
  ctx.lineWidth = 2;

  // Tapered body triangle
  ctx.beginPath();
  ctx.moveTo(x, y - 10);       // nose
  ctx.lineTo(x - 7, y + 6);    // left base
  ctx.lineTo(x + 7, y + 6);    // right base
  ctx.closePath();
  ctx.stroke();

  // Landing struts — two small angled lines extending below the base
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  // Left strut
  ctx.moveTo(x - 5, y + 6);
  ctx.lineTo(x - 8, y + 12);
  // Right strut
  ctx.moveTo(x + 5, y + 6);
  ctx.lineTo(x + 8, y + 12);
  ctx.stroke();

  // Strut feet — small horizontal bars
  ctx.beginPath();
  ctx.moveTo(x - 10, y + 12);
  ctx.lineTo(x - 6, y + 12);
  ctx.moveTo(x + 6, y + 12);
  ctx.lineTo(x + 10, y + 12);
  ctx.stroke();

  // Thrust flame
  if (ship.thrusting && !isCrashed) {
    ctx.shadowColor = '#FF8C00';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#FFB300';
    ctx.beginPath();
    const flameLen = 6 + Math.random() * 6;
    ctx.moveTo(x - 4, y + 6);
    ctx.lineTo(x, y + 6 + flameLen);
    ctx.lineTo(x + 4, y + 6);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}
