import { CANVAS_WIDTH, CANVAS_HEIGHT, PhysicsConfig } from './constants';
import type { Ship } from './types';

/** HUD layout constants */
const MARGIN = 12;
const FONT_SIZE = 13;
const FONT = `${FONT_SIZE}px monospace`;
const FUEL_BAR_WIDTH = 120;
const FUEL_BAR_HEIGHT = 10;

/** Colors */
const COLOR_AMBER = '#FFB300';
const COLOR_RED = '#FF1744';
const COLOR_BLUE = '#64B5F6';
const COLOR_WHITE = '#FFFFFF';

/** Opacity */
const OPACITY_NORMAL = 0.6;
const OPACITY_WARNING = 1.0;

/** Low-fuel pulse threshold */
const FUEL_WARN_THRESHOLD = 0.2;

/** Parse a hex color (#RRGGBB) into [r, g, b]. */
function hexToRGB(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

/** Linearly interpolate between two hex colors. t=0→colorA, t=1→colorB. */
function lerpColor(colorA: string, colorB: string, t: number): string {
  const [rA, gA, bA] = hexToRGB(colorA);
  const [rB, gB, bB] = hexToRGB(colorB);
  const r = Math.round(rA + (rB - rA) * t);
  const g = Math.round(gA + (gB - gA) * t);
  const b = Math.round(bA + (bB - bA) * t);
  return `rgb(${r},${g},${b})`;
}

/** Render the in-game HUD. Call once per frame during the 'playing' phase. */
export function drawHUD(
  ctx: CanvasRenderingContext2D,
  ship: Ship,
  level: number,
  score: number,
  time: number,
): void {
  ctx.save();
  ctx.font = FONT;
  ctx.textBaseline = 'top';

  const fuelPct = ship.fuelCapacity > 0
    ? ship.fuelRemaining / ship.fuelCapacity
    : 0;
  const isLowFuel = fuelPct < FUEL_WARN_THRESHOLD;
  const descentSpeed = Math.max(0, ship.vel.y);
  const isUnsafeVelocity = descentSpeed > PhysicsConfig.landingSpeedMax;
  const altitude = Math.max(0, Math.round(CANVAS_HEIGHT - ship.pos.y));

  // ── Top-left: Fuel bar ──────────────────────────────────────────────
  {
    const x = MARGIN;
    const y = MARGIN;

    // Pulse opacity when fuel is low
    let alpha: number;
    if (isLowFuel) {
      // Gentle pulse: oscillate between 0.5 and 1.0 at ~1.5 Hz
      alpha = 0.5 + 0.5 * Math.abs(Math.sin(time * 1.5 * Math.PI));
    } else {
      alpha = OPACITY_NORMAL;
    }
    ctx.globalAlpha = alpha;

    // Bar background
    ctx.fillStyle = '#222';
    ctx.fillRect(x, y, FUEL_BAR_WIDTH, FUEL_BAR_HEIGHT);

    // Bar fill — color interpolates from amber to red as fuel depletes
    const fillWidth = FUEL_BAR_WIDTH * fuelPct;
    if (fillWidth > 0) {
      const barColor = lerpColor(COLOR_AMBER, COLOR_RED, 1 - fuelPct);
      ctx.fillStyle = barColor;
      ctx.fillRect(x, y, fillWidth, FUEL_BAR_HEIGHT);
    }

    // Bar border
    ctx.strokeStyle = '#555';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, FUEL_BAR_WIDTH, FUEL_BAR_HEIGHT);

    // Percentage label below the bar
    ctx.fillStyle = COLOR_WHITE;
    ctx.textAlign = 'left';
    ctx.fillText(`${Math.round(fuelPct * 100)}%`, x, y + FUEL_BAR_HEIGHT + 3);
  }

  // ── Top-right: Altitude ─────────────────────────────────────────────
  {
    ctx.globalAlpha = OPACITY_NORMAL;
    ctx.fillStyle = COLOR_BLUE;
    ctx.textAlign = 'right';
    ctx.fillText(`ALT ${altitude}`, CANVAS_WIDTH - MARGIN, MARGIN);
  }

  // ── Top-right (below altitude): Velocity ────────────────────────────
  {
    ctx.globalAlpha = isUnsafeVelocity ? OPACITY_WARNING : OPACITY_NORMAL;
    ctx.fillStyle = isUnsafeVelocity ? COLOR_RED : COLOR_WHITE;
    ctx.textAlign = 'right';
    ctx.fillText(
      `VEL ${Math.round(descentSpeed)}`,
      CANVAS_WIDTH - MARGIN,
      MARGIN + FONT_SIZE + 4,
    );
  }

  // ── Bottom-left: Level ──────────────────────────────────────────────
  {
    ctx.globalAlpha = OPACITY_NORMAL;
    ctx.fillStyle = COLOR_WHITE;
    ctx.textAlign = 'left';
    ctx.fillText(`LVL ${level}`, MARGIN, CANVAS_HEIGHT - MARGIN - FONT_SIZE);
  }

  // ── Bottom-right: Score ─────────────────────────────────────────────
  {
    ctx.globalAlpha = OPACITY_NORMAL;
    ctx.fillStyle = COLOR_WHITE;
    ctx.textAlign = 'right';
    ctx.fillText(
      `${score}`,
      CANVAS_WIDTH - MARGIN,
      CANVAS_HEIGHT - MARGIN - FONT_SIZE,
    );
  }

  ctx.restore();
}
