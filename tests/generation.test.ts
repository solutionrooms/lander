import { describe, it, expect } from 'vitest';
import { mulberry32, generateLevel, measureMinGap } from '../src/generation';
import { ShipConfig, CANVAS_WIDTH, CANVAS_HEIGHT } from '../src/constants';

describe('mulberry32', () => {
  it('produces deterministic output for the same seed', () => {
    const rng1 = mulberry32(42);
    const rng2 = mulberry32(42);
    for (let i = 0; i < 100; i++) {
      expect(rng1()).toBe(rng2());
    }
  });

  it('produces different output for different seeds', () => {
    const rng1 = mulberry32(1);
    const rng2 = mulberry32(2);
    // At least one of the first 5 values should differ
    let allSame = true;
    for (let i = 0; i < 5; i++) {
      if (rng1() !== rng2()) allSame = false;
    }
    expect(allSame).toBe(false);
  });

  it('produces values in [0, 1)', () => {
    const rng = mulberry32(12345);
    for (let i = 0; i < 1000; i++) {
      const v = rng();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe('generateLevel', () => {
  it('generates a level with triangles and a pad', () => {
    const level = generateLevel(1, 42);
    expect(level.number).toBe(1);
    expect(level.seed).toBe(42);
    expect(level.triangles.length).toBeGreaterThan(0);
    expect(level.pad).toBeDefined();
    expect(level.pad.width).toBeGreaterThanOrEqual(60);
  });

  it('is deterministic — same seed produces same level', () => {
    const a = generateLevel(3, 999);
    const b = generateLevel(3, 999);
    expect(a.triangles.length).toBe(b.triangles.length);
    for (let i = 0; i < a.triangles.length; i++) {
      expect(a.triangles[i]).toEqual(b.triangles[i]);
    }
    expect(a.pad).toEqual(b.pad);
  });

  it('increases triangle count with level number', () => {
    const l1 = generateLevel(1, 100);
    const l5 = generateLevel(5, 100);
    expect(l5.triangles.length).toBeGreaterThan(l1.triangles.length);
  });

  it('shrinks landing pad with difficulty', () => {
    const l1 = generateLevel(1, 42);
    const l8 = generateLevel(8, 42);
    expect(l8.pad.width).toBeLessThanOrEqual(l1.pad.width);
  });

  it('landing pad stays within canvas bounds', () => {
    for (let seed = 0; seed < 50; seed++) {
      const level = generateLevel(1, seed);
      expect(level.pad.x).toBeGreaterThanOrEqual(0);
      expect(level.pad.x + level.pad.width).toBeLessThanOrEqual(CANVAS_WIDTH);
      expect(level.pad.y).toBeLessThan(CANVAS_HEIGHT);
    }
  });

  it('all triangles are within canvas bounds', () => {
    for (let seed = 0; seed < 20; seed++) {
      const level = generateLevel(3, seed);
      for (const tri of level.triangles) {
        // At least one vertex should be on screen
        const xs = [tri.a.x, tri.b.x, tri.c.x];
        const ys = [tri.a.y, tri.b.y, tri.c.y];
        expect(Math.max(...xs)).toBeGreaterThan(0);
        expect(Math.min(...ys)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe('measureMinGap', () => {
  it('reports a navigable gap for generated levels', () => {
    for (let seed = 0; seed < 30; seed++) {
      const level = generateLevel(1, seed);
      const minGap = measureMinGap(level);
      // Min gap should be wide enough for the ship (2× ship diameter is comfortable)
      expect(minGap).toBeGreaterThan(ShipConfig.radius * 2);
    }
  });

  it('reports a gap at higher difficulty levels', () => {
    for (let seed = 0; seed < 20; seed++) {
      const level = generateLevel(5, seed);
      const minGap = measureMinGap(level);
      expect(minGap).toBeGreaterThan(ShipConfig.radius * 2);
    }
  });

  it('returns full width for a level with no triangles', () => {
    const level = generateLevel(1, 42);
    level.triangles = [];
    expect(measureMinGap(level)).toBe(CANVAS_WIDTH);
  });
});
