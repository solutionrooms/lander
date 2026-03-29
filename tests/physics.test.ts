import { describe, it, expect } from 'vitest';
import { physicsTick, createShip, type InputState } from '../src/physics';
import { PhysicsConfig, CANVAS_WIDTH } from '../src/constants';

/** Helper: a mock input where nothing is held */
function noInput(): InputState {
  return { isHeld: () => false };
}

/** Helper: an input where specific keys are held */
function heldKeys(...keys: string[]): InputState {
  const set = new Set(keys);
  return { isHeld: (code: string) => set.has(code) };
}

const DT = 1 / 60;

describe('createShip', () => {
  it('creates a ship at the given spawn position', () => {
    const ship = createShip(100, 50);
    expect(ship.pos).toEqual({ x: 100, y: 50 });
    expect(ship.prevPos).toEqual({ x: 100, y: 50 });
    expect(ship.vel).toEqual({ x: 0, y: 0 });
    expect(ship.thrusting).toBe(false);
  });

  it('sets fuel to full capacity', () => {
    const ship = createShip(0, 0);
    expect(ship.fuelRemaining).toBe(ship.fuelCapacity);
    expect(ship.fuelRemaining).toBeGreaterThan(0);
  });
});

describe('physicsTick — gravity', () => {
  it('applies gravity when no input is given', () => {
    const ship = createShip(240, 100);
    physicsTick(ship, noInput(), DT);
    expect(ship.vel.y).toBeCloseTo(PhysicsConfig.gravity * DT);
    expect(ship.pos.y).toBeGreaterThan(100);
  });

  it('accelerates consistently over multiple ticks', () => {
    const ship = createShip(240, 100);
    for (let i = 0; i < 60; i++) {
      physicsTick(ship, noInput(), DT);
    }
    // After 1 second of freefall: vy ≈ gravity * 1s = 80 px/s
    expect(ship.vel.y).toBeCloseTo(PhysicsConfig.gravity, 0);
  });
});

describe('physicsTick — thrust', () => {
  it('applies upward thrust when ArrowUp is held', () => {
    const ship = createShip(240, 360);
    physicsTick(ship, heldKeys('ArrowUp'), DT);
    // Net acceleration = thrust - gravity (both applied in same tick)
    const expectedVy = -PhysicsConfig.thrust * DT + PhysicsConfig.gravity * DT;
    expect(ship.vel.y).toBeCloseTo(expectedVy);
    expect(ship.thrusting).toBe(true);
  });

  it('applies upward thrust when KeyW is held', () => {
    const ship = createShip(240, 360);
    physicsTick(ship, heldKeys('KeyW'), DT);
    const expectedVy = -PhysicsConfig.thrust * DT + PhysicsConfig.gravity * DT;
    expect(ship.vel.y).toBeCloseTo(expectedVy);
    expect(ship.thrusting).toBe(true);
  });

  it('does not thrust when fuel is empty', () => {
    const ship = createShip(240, 360);
    ship.fuelRemaining = 0;
    physicsTick(ship, heldKeys('ArrowUp'), DT);
    // Only gravity, no thrust
    expect(ship.vel.y).toBeCloseTo(PhysicsConfig.gravity * DT);
    expect(ship.thrusting).toBe(false);
  });

  it('consumes fuel while thrusting', () => {
    const ship = createShip(240, 360);
    const startFuel = ship.fuelRemaining;
    physicsTick(ship, heldKeys('ArrowUp'), DT);
    expect(ship.fuelRemaining).toBeLessThan(startFuel);
    expect(ship.fuelRemaining).toBeCloseTo(startFuel - ship.fuelConsumptionRate * DT);
  });

  it('does not reduce fuel below zero', () => {
    const ship = createShip(240, 360);
    ship.fuelRemaining = 0.001;
    physicsTick(ship, heldKeys('ArrowUp'), DT);
    expect(ship.fuelRemaining).toBe(0);
  });
});

describe('physicsTick — lateral movement', () => {
  it('accelerates left when ArrowLeft is held', () => {
    const ship = createShip(240, 360);
    physicsTick(ship, heldKeys('ArrowLeft'), DT);
    expect(ship.vel.x).toBeLessThan(0);
  });

  it('accelerates left when KeyA is held', () => {
    const ship = createShip(240, 360);
    physicsTick(ship, heldKeys('KeyA'), DT);
    expect(ship.vel.x).toBeLessThan(0);
  });

  it('accelerates right when ArrowRight is held', () => {
    const ship = createShip(240, 360);
    physicsTick(ship, heldKeys('ArrowRight'), DT);
    expect(ship.vel.x).toBeGreaterThan(0);
  });

  it('accelerates right when KeyD is held', () => {
    const ship = createShip(240, 360);
    physicsTick(ship, heldKeys('KeyD'), DT);
    expect(ship.vel.x).toBeGreaterThan(0);
  });

  it('clamps horizontal velocity to maxVx', () => {
    const ship = createShip(240, 360);
    ship.vel.x = PhysicsConfig.maxVx + 100;
    physicsTick(ship, heldKeys('ArrowRight'), DT);
    expect(ship.vel.x).toBeLessThanOrEqual(PhysicsConfig.maxVx);
  });

  it('clamps negative horizontal velocity to -maxVx', () => {
    const ship = createShip(240, 360);
    ship.vel.x = -(PhysicsConfig.maxVx + 100);
    physicsTick(ship, heldKeys('ArrowLeft'), DT);
    expect(ship.vel.x).toBeGreaterThanOrEqual(-PhysicsConfig.maxVx);
  });
});

describe('physicsTick — damping', () => {
  it('reduces horizontal velocity when no lateral input', () => {
    const ship = createShip(240, 360);
    ship.vel.x = 100;
    physicsTick(ship, noInput(), DT);
    expect(ship.vel.x).toBeCloseTo(100 * PhysicsConfig.damping);
  });
});

describe('physicsTick — previous position', () => {
  it('saves current position as prevPos before moving', () => {
    const ship = createShip(200, 300);
    physicsTick(ship, noInput(), DT);
    expect(ship.prevPos).toEqual({ x: 200, y: 300 });
    expect(ship.pos.x).toBeCloseTo(200);
    expect(ship.pos.y).not.toBe(300);
  });
});

describe('physicsTick — screen bounds', () => {
  it('clamps ship to left edge', () => {
    const ship = createShip(5, 360);
    ship.vel.x = -500;
    physicsTick(ship, noInput(), DT);
    expect(ship.pos.x).toBeGreaterThanOrEqual(ship.radius);
    expect(ship.vel.x).toBe(0);
  });

  it('clamps ship to right edge', () => {
    const ship = createShip(CANVAS_WIDTH - 5, 360);
    ship.vel.x = 500;
    physicsTick(ship, noInput(), DT);
    expect(ship.pos.x).toBeLessThanOrEqual(CANVAS_WIDTH - ship.radius);
    expect(ship.vel.x).toBe(0);
  });
});

describe('physicsTick — frame-rate independence', () => {
  it('produces consistent results at different timesteps', () => {
    // Simulate 1 second at 30fps vs 60fps
    const ship30 = createShip(240, 100);
    const ship60 = createShip(240, 100);

    const dt30 = 1 / 30;
    const dt60 = 1 / 60;

    for (let i = 0; i < 30; i++) physicsTick(ship30, noInput(), dt30);
    for (let i = 0; i < 60; i++) physicsTick(ship60, noInput(), dt60);

    // Positions should be close (Euler integration differs slightly at different dt)
    const yDiff = Math.abs(ship30.pos.y - ship60.pos.y);
    expect(yDiff).toBeLessThan(2); // within 2px after 1 second of freefall
    expect(ship30.vel.y).toBeCloseTo(ship60.vel.y, 0);
  });
});
