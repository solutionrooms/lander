import type { Vec2, Triangle, Ship, LandingPad } from './types';
import { PhysicsConfig, CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';

// ── Primitive helpers ───────────────────────────────────────────

function sign(p: Vec2, a: Vec2, b: Vec2): number {
  return (p.x - b.x) * (a.y - b.y) - (a.x - b.x) * (p.y - b.y);
}

export function pointInTriangle(p: Vec2, tri: Triangle): boolean {
  const d1 = sign(p, tri.a, tri.b);
  const d2 = sign(p, tri.b, tri.c);
  const d3 = sign(p, tri.c, tri.a);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

export function distPointToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

export function circleIntersectsTriangle(center: Vec2, radius: number, tri: Triangle): boolean {
  if (pointInTriangle(center, tri)) return true;
  const edges: [Vec2, Vec2][] = [
    [tri.a, tri.b],
    [tri.b, tri.c],
    [tri.c, tri.a],
  ];
  for (const [a, b] of edges) {
    if (distPointToSegment(center, a, b) < radius) return true;
  }
  return false;
}

// ── Spatial Grid ────────────────────────────────────────────────

export class SpatialGrid {
  private cells: Triangle[][];
  private cellW: number;
  private cellH: number;

  constructor(
    private cols: number,
    private rows: number,
    width: number = CANVAS_WIDTH,
    height: number = CANVAS_HEIGHT,
  ) {
    this.cellW = width / cols;
    this.cellH = height / rows;
    this.cells = new Array(cols * rows);
    for (let i = 0; i < this.cells.length; i++) {
      this.cells[i] = [];
    }
  }

  /** Clear all cells */
  clear(): void {
    for (const cell of this.cells) {
      cell.length = 0;
    }
  }

  /** Insert a triangle into all cells it overlaps */
  insert(tri: Triangle): void {
    const minX = Math.min(tri.a.x, tri.b.x, tri.c.x);
    const maxX = Math.max(tri.a.x, tri.b.x, tri.c.x);
    const minY = Math.min(tri.a.y, tri.b.y, tri.c.y);
    const maxY = Math.max(tri.a.y, tri.b.y, tri.c.y);

    const col0 = Math.max(0, Math.floor(minX / this.cellW));
    const col1 = Math.min(this.cols - 1, Math.floor(maxX / this.cellW));
    const row0 = Math.max(0, Math.floor(minY / this.cellH));
    const row1 = Math.min(this.rows - 1, Math.floor(maxY / this.cellH));

    for (let r = row0; r <= row1; r++) {
      for (let c = col0; c <= col1; c++) {
        this.cells[r * this.cols + c].push(tri);
      }
    }
  }

  /** Populate the grid from a list of triangles */
  build(triangles: Triangle[]): void {
    this.clear();
    for (const tri of triangles) {
      this.insert(tri);
    }
  }

  /** Return candidate triangles for a given position */
  query(pos: Vec2): Triangle[] {
    const c = Math.floor(pos.x / this.cellW);
    const r = Math.floor(pos.y / this.cellH);
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return [];
    return this.cells[r * this.cols + c];
  }
}

// ── High-level collision checks ─────────────────────────────────

/** Check ship against triangles using spatial grid for efficiency */
export function checkTriangleCollision(ship: Ship, grid: SpatialGrid): boolean {
  const candidates = grid.query(ship.pos);
  for (const tri of candidates) {
    if (circleIntersectsTriangle(ship.pos, ship.radius, tri)) return true;
  }
  return false;
}

/** Brute-force collision for small triangle counts or tests */
export function checkTriangleCollisionBrute(ship: Ship, triangles: Triangle[]): boolean {
  for (const tri of triangles) {
    if (circleIntersectsTriangle(ship.pos, ship.radius, tri)) return true;
  }
  return false;
}

/** Check if ship has landed or crashed on the pad */
export function checkLanding(ship: Ship, pad: LandingPad): 'landed' | 'crashed' | null {
  const onPad =
    ship.pos.x >= pad.x &&
    ship.pos.x <= pad.x + pad.width &&
    ship.pos.y + ship.radius >= pad.y &&
    ship.pos.y + ship.radius <= pad.y + pad.height;

  if (!onPad) return null;

  if (Math.abs(ship.vel.y) <= PhysicsConfig.landingSpeedMax) {
    return 'landed';
  }
  return 'crashed';
}

/** Check if ship has fallen below the screen */
export function checkOutOfBounds(ship: Ship): boolean {
  return ship.pos.y - ship.radius > CANVAS_HEIGHT;
}
