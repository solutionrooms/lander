import { describe, it, expect } from 'vitest';
import { calculateLandingScore } from '../src/scoring';
import { createShip } from '../src/physics';
import { PhysicsConfig } from '../src/constants';
import type { LandingPad } from '../src/types';

const PAD: LandingPad = { x: 200, y: 690, width: 80, height: 6 };
const PAD_CENTER = PAD.x + PAD.width / 2;

describe('calculateLandingScore', () => {
  it('awards full fuel base when fuel is at 100%', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.vel.y = 10;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.fuelBase).toBe(1000);
  });

  it('awards zero fuel base when fuel is empty', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.fuelRemaining = 0;
    ship.vel.y = 10;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.fuelBase).toBe(0);
  });

  it('awards proportional fuel base', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.fuelRemaining = ship.fuelCapacity * 0.5;
    ship.vel.y = 10;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.fuelBase).toBe(500);
  });

  it('awards speed bonus for landing under half safe velocity', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.vel.y = PhysicsConfig.landingSpeedMax * 0.4;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.speedBonus).toBe(500);
  });

  it('does not award speed bonus at exactly half safe velocity', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.vel.y = PhysicsConfig.landingSpeedMax / 2;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.speedBonus).toBe(0);
  });

  it('does not award speed bonus for fast landings', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.vel.y = PhysicsConfig.landingSpeedMax * 0.9;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.speedBonus).toBe(0);
  });

  it('awards full precision bonus at pad center', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.vel.y = 10;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.precisionBonus).toBe(300);
  });

  it('awards zero precision bonus at pad edge', () => {
    const ship = createShip(PAD.x, 685);
    ship.vel.y = 10;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.precisionBonus).toBe(0);
  });

  it('awards partial precision bonus between center and edge', () => {
    const ship = createShip(PAD_CENTER + PAD.width / 4, 685);
    ship.vel.y = 10;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.precisionBonus).toBeGreaterThan(0);
    expect(result.precisionBonus).toBeLessThan(300);
    expect(result.precisionBonus).toBe(150); // 50% of 300
  });

  it('applies level multiplier', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.vel.y = 10;
    const l1 = calculateLandingScore(ship, PAD, 1);
    expect(l1.levelMultiplier).toBeCloseTo(1.1);

    // Reset ship for level 5
    const ship2 = createShip(PAD_CENTER, 685);
    ship2.vel.y = 10;
    const l5 = calculateLandingScore(ship2, PAD, 5);
    expect(l5.levelMultiplier).toBeCloseTo(1.5);
    expect(l5.total).toBeGreaterThan(l1.total);
  });

  it('returns total as the rounded product of components and multiplier', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.vel.y = PhysicsConfig.landingSpeedMax * 0.4;
    const result = calculateLandingScore(ship, PAD, 1);
    const expected = Math.round((result.fuelBase + result.speedBonus + result.precisionBonus) * result.levelMultiplier);
    expect(result.total).toBe(expected);
  });

  it('handles zero fuel capacity gracefully', () => {
    const ship = createShip(PAD_CENTER, 685);
    ship.fuelCapacity = 0;
    ship.fuelRemaining = 0;
    ship.vel.y = 10;
    const result = calculateLandingScore(ship, PAD, 1);
    expect(result.fuelBase).toBe(0);
    expect(result.total).toBeGreaterThanOrEqual(0);
  });
});
