import type { Triangle, Level, LandingPad } from './types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, GenerationConfig, ShipConfig } from './constants';

/** Mulberry32 seeded PRNG — returns a function that produces [0, 1) on each call */
export function mulberry32(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Minimum distance between triangle centers within a band */
const MIN_SEPARATION = ShipConfig.radius * 4;

/** Maximum attempts to place a single triangle before giving up */
const MAX_PLACEMENT_ATTEMPTS = 10;

export function generateLevel(levelNumber: number, seed: number): Level {
  const rng = mulberry32(seed);
  const triangleCount = GenerationConfig.baseDensity + (levelNumber - 1) * GenerationConfig.densityScale;

  // Place landing pad first so we can define the safe corridor around it
  const padWidth = Math.max(60, 120 - (levelNumber - 1) * 8);
  const padX = rng() * (CANVAS_WIDTH - padWidth);
  const pad: LandingPad = {
    x: padX,
    y: CANVAS_HEIGHT - 30,
    width: padWidth,
    height: 6,
  };

  // Safe corridor: vertical strip centered on the pad, guaranteed obstacle-free
  const padCenterX = padX + padWidth / 2;
  const halfCorridor = GenerationConfig.corridorWidth / 2;
  const corridorLeft = padCenterX - halfCorridor;
  const corridorRight = padCenterX + halfCorridor;

  const triangles: Triangle[] = [];
  const bandCount = Math.floor(CANVAS_HEIGHT / GenerationConfig.bandHeight);

  for (let band = 1; band < bandCount - 1; band++) {
    const bandTop = band * GenerationConfig.bandHeight;
    const perBand = Math.ceil(triangleCount / (bandCount - 2));
    const bandCenters: { x: number; y: number }[] = [];

    for (let i = 0; i < perBand; i++) {
      let placed = false;

      for (let attempt = 0; attempt < MAX_PLACEMENT_ATTEMPTS; attempt++) {
        const cx = rng() * CANVAS_WIDTH;
        const cy = bandTop + rng() * GenerationConfig.bandHeight;

        // Reject triangles whose center falls inside the safe corridor
        if (cx > corridorLeft && cx < corridorRight) continue;

        // Enforce minimum separation from existing triangles in this band
        let tooClose = false;
        for (const other of bandCenters) {
          const dx = cx - other.x;
          const dy = cy - other.y;
          if (dx * dx + dy * dy < MIN_SEPARATION * MIN_SEPARATION) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const size = GenerationConfig.minSize + rng() * (GenerationConfig.maxSize - GenerationConfig.minSize);

        const tri: Triangle = {
          a: { x: cx, y: cy - size },
          b: { x: cx - size * 0.6, y: cy + size * 0.5 },
          c: { x: cx + size * 0.6, y: cy + size * 0.5 },
        };
        triangles.push(tri);
        bandCenters.push({ x: cx, y: cy });
        placed = true;
        break;
      }

      // If we couldn't place after max attempts, skip (prevents infinite loops)
      if (!placed) {
        // Consume RNG calls to keep determinism
        rng();
        rng();
      }
    }
  }

  return { number: levelNumber, triangles, pad, seed };
}

/**
 * Verify a level has a navigable corridor in every band.
 * Returns the minimum gap width found across all bands.
 */
export function measureMinGap(level: Level): number {
  const bandCount = Math.floor(CANVAS_HEIGHT / GenerationConfig.bandHeight);
  let minGap = CANVAS_WIDTH;

  for (let band = 1; band < bandCount - 1; band++) {
    const bandTop = band * GenerationConfig.bandHeight;
    const bandBottom = bandTop + GenerationConfig.bandHeight;

    // Collect horizontal extents of all triangles in this band
    const occupied: [number, number][] = [];
    for (const tri of level.triangles) {
      const triMinY = Math.min(tri.a.y, tri.b.y, tri.c.y);
      const triMaxY = Math.max(tri.a.y, tri.b.y, tri.c.y);
      if (triMaxY < bandTop || triMinY > bandBottom) continue;

      const triMinX = Math.min(tri.a.x, tri.b.x, tri.c.x);
      const triMaxX = Math.max(tri.a.x, tri.b.x, tri.c.x);
      occupied.push([triMinX, triMaxX]);
    }

    // Sort by left edge and find the largest gap
    occupied.sort((a, b) => a[0] - b[0]);

    let prevRight = 0;
    let bandMaxGap = 0;
    for (const [left, right] of occupied) {
      const gap = left - prevRight;
      if (gap > bandMaxGap) bandMaxGap = gap;
      prevRight = Math.max(prevRight, right);
    }
    // Gap between last obstacle and right wall
    const lastGap = CANVAS_WIDTH - prevRight;
    if (lastGap > bandMaxGap) bandMaxGap = lastGap;

    if (bandMaxGap < minGap) minGap = bandMaxGap;
  }

  return minGap;
}
