import type { Ship, LandingPad } from './types';
import { PhysicsConfig } from './constants';

export interface ScoreBreakdown {
  fuelBase: number;
  speedBonus: number;
  precisionBonus: number;
  levelMultiplier: number;
  total: number;
}

/**
 * Calculate landing score per the Game Mechanics Spec.
 *
 * - Base: 1000 × remaining fuel%
 * - Speed bonus: +500 if landing speed < half of safe threshold
 * - Precision bonus: +300 × (1 - distance from pad center / half pad width), min 0
 * - Level multiplier: × (1 + 0.1 × level)
 */
export function calculateLandingScore(
  ship: Ship,
  pad: LandingPad,
  levelNumber: number,
): ScoreBreakdown {
  const fuelPct = ship.fuelCapacity > 0 ? ship.fuelRemaining / ship.fuelCapacity : 0;
  const fuelBase = Math.round(1000 * fuelPct);

  const landingSpeed = Math.abs(ship.vel.y);
  const speedBonus = landingSpeed < PhysicsConfig.landingSpeedMax / 2 ? 500 : 0;

  const padCenter = pad.x + pad.width / 2;
  const distFromCenter = Math.abs(ship.pos.x - padCenter);
  const halfPadWidth = pad.width / 2;
  const precisionRatio = Math.max(0, 1 - distFromCenter / halfPadWidth);
  const precisionBonus = Math.round(300 * precisionRatio);

  const levelMultiplier = 1 + 0.1 * levelNumber;
  const rawTotal = (fuelBase + speedBonus + precisionBonus) * levelMultiplier;
  const total = Math.round(rawTotal);

  return { fuelBase, speedBonus, precisionBonus, levelMultiplier, total };
}
