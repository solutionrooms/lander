import { PhysicsConfig, CANVAS_WIDTH, ShipConfig } from './constants';
import type { Ship } from './types';

/** Describes which keys are currently held — decoupled from InputManager for testability */
export interface InputState {
  isHeld(code: string): boolean;
}

/** Create a fresh ship at spawn position */
export function createShip(spawnX: number, spawnY: number): Ship {
  return {
    pos: { x: spawnX, y: spawnY },
    vel: { x: 0, y: 0 },
    prevPos: { x: spawnX, y: spawnY },
    radius: ShipConfig.radius,
    fuelCapacity: ShipConfig.fuelCapacity,
    fuelConsumptionRate: ShipConfig.fuelConsumptionRate,
    fuelRemaining: ShipConfig.fuelCapacity,
    thrusting: false,
  };
}

/** Apply one physics tick to the ship. Mutates ship in place. */
export function physicsTick(ship: Ship, input: InputState, dt: number): void {
  ship.prevPos.x = ship.pos.x;
  ship.prevPos.y = ship.pos.y;

  // Thrust (only if fuel remains)
  ship.thrusting = (input.isHeld('ArrowUp') || input.isHeld('KeyW')) && ship.fuelRemaining > 0;
  if (ship.thrusting) {
    ship.vel.y -= PhysicsConfig.thrust * dt;
    ship.fuelRemaining = Math.max(0, ship.fuelRemaining - ship.fuelConsumptionRate * dt);
  }

  // Lateral movement
  if (input.isHeld('ArrowLeft') || input.isHeld('KeyA')) {
    ship.vel.x -= PhysicsConfig.lateral * dt;
  }
  if (input.isHeld('ArrowRight') || input.isHeld('KeyD')) {
    ship.vel.x += PhysicsConfig.lateral * dt;
  }

  // Gravity
  ship.vel.y += PhysicsConfig.gravity * dt;

  // Horizontal damping
  ship.vel.x *= PhysicsConfig.damping;

  // Clamp horizontal velocity
  ship.vel.x = Math.max(-PhysicsConfig.maxVx, Math.min(PhysicsConfig.maxVx, ship.vel.x));

  // Integrate position
  ship.pos.x += ship.vel.x * dt;
  ship.pos.y += ship.vel.y * dt;

  // Clamp horizontal position to screen bounds
  const r = ship.radius;
  if (ship.pos.x < r) {
    ship.pos.x = r;
    ship.vel.x = 0;
  } else if (ship.pos.x > CANVAS_WIDTH - r) {
    ship.pos.x = CANVAS_WIDTH - r;
    ship.vel.x = 0;
  }
}
