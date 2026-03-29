import { describe, it, expect } from 'vitest';
import {
  pointInTriangle,
  circleIntersectsTriangle,
  distPointToSegment,
  SpatialGrid,
  checkTriangleCollision,
  checkTriangleCollisionBrute,
  checkLanding,
  checkOutOfBounds,
} from '../src/collision';
import { createShip } from '../src/physics';
import { PhysicsConfig, CANVAS_HEIGHT } from '../src/constants';
import type { Triangle, LandingPad } from '../src/types';

// ── Test Fixtures ───────────────────────────────────────────────

/** Simple equilateral-ish triangle at origin */
const TRI: Triangle = {
  a: { x: 100, y: 50 },
  b: { x: 80, y: 90 },
  c: { x: 120, y: 90 },
};

const PAD: LandingPad = { x: 200, y: 690, width: 80, height: 6 };

// ── pointInTriangle ─────────────────────────────────────────────

describe('pointInTriangle', () => {
  it('returns true for a point inside the triangle', () => {
    expect(pointInTriangle({ x: 100, y: 70 }, TRI)).toBe(true);
  });

  it('returns false for a point outside the triangle', () => {
    expect(pointInTriangle({ x: 50, y: 50 }, TRI)).toBe(false);
  });

  it('returns true for a point on the edge (boundary)', () => {
    // Midpoint of edge a→b
    const mid = { x: (TRI.a.x + TRI.b.x) / 2, y: (TRI.a.y + TRI.b.y) / 2 };
    expect(pointInTriangle(mid, TRI)).toBe(true);
  });

  it('returns true for a point at a vertex', () => {
    expect(pointInTriangle(TRI.a, TRI)).toBe(true);
  });
});

// ── distPointToSegment ──────────────────────────────────────────

describe('distPointToSegment', () => {
  it('returns 0 for a point on the segment', () => {
    expect(distPointToSegment({ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(0);
  });

  it('returns perpendicular distance for a point off the segment', () => {
    expect(distPointToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(3);
  });

  it('returns distance to nearest endpoint for points beyond segment', () => {
    const d = distPointToSegment({ x: -3, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 });
    expect(d).toBeCloseTo(5); // 3-4-5 triangle
  });

  it('handles degenerate zero-length segment', () => {
    const d = distPointToSegment({ x: 3, y: 4 }, { x: 0, y: 0 }, { x: 0, y: 0 });
    expect(d).toBeCloseTo(5);
  });
});

// ── circleIntersectsTriangle ────────────────────────────────────

describe('circleIntersectsTriangle', () => {
  it('returns true when circle center is inside the triangle', () => {
    expect(circleIntersectsTriangle({ x: 100, y: 70 }, 5, TRI)).toBe(true);
  });

  it('returns true when circle overlaps an edge', () => {
    // Point just outside the triangle, close to edge a→b, with large enough radius
    // Edge a→b: (100,50)→(80,90). Point (85,75) is near midpoint, dist ~5px from edge
    expect(circleIntersectsTriangle({ x: 85, y: 75 }, 15, TRI)).toBe(true);
  });

  it('returns false when circle is far from the triangle', () => {
    expect(circleIntersectsTriangle({ x: 300, y: 300 }, 5, TRI)).toBe(false);
  });

  it('returns false when circle is close but not touching', () => {
    expect(circleIntersectsTriangle({ x: 50, y: 50 }, 1, TRI)).toBe(false);
  });

  it('returns true for zero-radius circle at vertex', () => {
    expect(circleIntersectsTriangle(TRI.a, 0, TRI)).toBe(true);
  });
});

// ── SpatialGrid ─────────────────────────────────────────────────

describe('SpatialGrid', () => {
  it('returns candidates for a position in a populated cell', () => {
    const grid = new SpatialGrid(4, 8, 480, 720);
    grid.build([TRI]);
    const candidates = grid.query({ x: 100, y: 70 });
    expect(candidates).toContain(TRI);
  });

  it('returns empty for a position far from any triangle', () => {
    const grid = new SpatialGrid(4, 8, 480, 720);
    grid.build([TRI]);
    const candidates = grid.query({ x: 400, y: 600 });
    expect(candidates).toHaveLength(0);
  });

  it('handles out-of-bounds queries gracefully', () => {
    const grid = new SpatialGrid(4, 8, 480, 720);
    grid.build([TRI]);
    expect(grid.query({ x: -10, y: -10 })).toHaveLength(0);
    expect(grid.query({ x: 9999, y: 9999 })).toHaveLength(0);
  });

  it('clears correctly when rebuilt', () => {
    const grid = new SpatialGrid(4, 8, 480, 720);
    grid.build([TRI]);
    expect(grid.query({ x: 100, y: 70 }).length).toBeGreaterThan(0);
    grid.build([]);
    expect(grid.query({ x: 100, y: 70 })).toHaveLength(0);
  });

  it('inserts triangle into multiple cells when it spans them', () => {
    const largeTri: Triangle = {
      a: { x: 0, y: 0 },
      b: { x: 480, y: 0 },
      c: { x: 240, y: 360 },
    };
    const grid = new SpatialGrid(4, 8, 480, 720);
    grid.build([largeTri]);
    // Should be in multiple cells
    expect(grid.query({ x: 60, y: 45 })).toContain(largeTri);
    expect(grid.query({ x: 420, y: 45 })).toContain(largeTri);
    expect(grid.query({ x: 240, y: 180 })).toContain(largeTri);
  });
});

// ── checkTriangleCollision (grid-based) ─────────────────────────

describe('checkTriangleCollision', () => {
  it('detects collision when ship overlaps a triangle', () => {
    const ship = createShip(100, 70);
    const grid = new SpatialGrid(4, 8, 480, 720);
    grid.build([TRI]);
    expect(checkTriangleCollision(ship, grid)).toBe(true);
  });

  it('returns false when ship is far from triangles', () => {
    const ship = createShip(400, 600);
    const grid = new SpatialGrid(4, 8, 480, 720);
    grid.build([TRI]);
    expect(checkTriangleCollision(ship, grid)).toBe(false);
  });
});

// ── checkTriangleCollisionBrute ─────────────────────────────────

describe('checkTriangleCollisionBrute', () => {
  it('matches grid-based collision results', () => {
    const ship = createShip(100, 70);
    const grid = new SpatialGrid(4, 8, 480, 720);
    grid.build([TRI]);
    expect(checkTriangleCollisionBrute(ship, [TRI])).toBe(checkTriangleCollision(ship, grid));
  });
});

// ── checkLanding ────────────────────────────────────────────────

describe('checkLanding', () => {
  it('returns "landed" when ship is on pad at safe speed', () => {
    const ship = createShip(240, PAD.y - 8 + 1); // overlap with pad
    ship.pos.y = PAD.y - ship.radius + 1;
    ship.vel.y = PhysicsConfig.landingSpeedMax * 0.5;
    expect(checkLanding(ship, PAD)).toBe('landed');
  });

  it('returns "crashed" when ship is on pad at unsafe speed', () => {
    const ship = createShip(240, PAD.y - 8 + 1);
    ship.pos.y = PAD.y - ship.radius + 1;
    ship.vel.y = PhysicsConfig.landingSpeedMax + 10;
    expect(checkLanding(ship, PAD)).toBe('crashed');
  });

  it('returns null when ship is not on the pad', () => {
    const ship = createShip(50, 100);
    expect(checkLanding(ship, PAD)).toBe(null);
  });

  it('returns "landed" at exactly the max safe speed', () => {
    const ship = createShip(240, PAD.y - 8 + 1);
    ship.pos.y = PAD.y - ship.radius + 1;
    ship.vel.y = PhysicsConfig.landingSpeedMax;
    expect(checkLanding(ship, PAD)).toBe('landed');
  });

  it('returns null when ship is above the pad (not touching)', () => {
    const ship = createShip(240, PAD.y - 50);
    ship.vel.y = 10;
    expect(checkLanding(ship, PAD)).toBe(null);
  });
});

// ── checkOutOfBounds ────────────────────────────────────────────

describe('checkOutOfBounds', () => {
  it('returns true when ship is below the screen', () => {
    const ship = createShip(240, CANVAS_HEIGHT + 20);
    expect(checkOutOfBounds(ship)).toBe(true);
  });

  it('returns false when ship is on screen', () => {
    const ship = createShip(240, 360);
    expect(checkOutOfBounds(ship)).toBe(false);
  });

  it('returns false when ship is exactly at screen bottom (partially visible)', () => {
    const ship = createShip(240, CANVAS_HEIGHT);
    expect(checkOutOfBounds(ship)).toBe(false);
  });
});
