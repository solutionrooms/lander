/** Physics tuning constants — all values are in px and px/s² */
export const PhysicsConfig = {
  /** Downward gravitational acceleration (px/s²) */
  gravity: 80,
  /** Upward thrust acceleration (px/s²) */
  thrust: 160,
  /** Lateral (left/right) acceleration (px/s²) */
  lateral: 100,
  /** Maximum horizontal velocity (px/s) */
  maxVx: 200,
  /** Horizontal velocity damping factor per tick (0–1) */
  damping: 0.98,
  /** Safe landing vertical velocity threshold (px/s) */
  landingSpeedMax: 60,
} as const;

/** Fixed physics tick rate */
export const TICK_RATE = 1 / 60;

/** Design resolution */
export const CANVAS_WIDTH = 480;
export const CANVAS_HEIGHT = 720;

/** Ship defaults */
export const ShipConfig = {
  /** Collision radius in pixels */
  radius: 8,
  /** Starting fuel capacity (acts as percentage — 100 = full) */
  fuelCapacity: 100,
  /**
   * Fuel consumed per second of active thrust.
   * Tuning note (levels 1-3): set to 7 for "generous fuel" in the tutorial zone.
   * At 7/s the player gets ~14.3s of thrust — enough to over-thrust and still land
   * with 30%+ fuel if they play reasonably. Tighten for later bands.
   */
  fuelConsumptionRate: 7,
} as const;

/** Level generation defaults */
export const GenerationConfig = {
  /** Height of each horizontal band (px) */
  bandHeight: 100,
  /**
   * Base triangle count at level 1.
   * Tuning note: 2 matches creative vision "Sparse (2-4)" for tutorial zone.
   * Progression: L1=2, L2=3, L3=4, L4=5 … L7=8, L8=9 … L13=14.
   * This aligns with all four terrain band targets in the creative vision.
   */
  baseDensity: 2,
  /** Additional triangles per level */
  densityScale: 1,
  /** Minimum triangle size (px) */
  minSize: 15,
  /** Maximum triangle size (px) */
  maxSize: 35,
  /**
   * Width of the safe descent corridor (px) centered on the landing pad.
   * No triangles spawn inside this corridor, guaranteeing a completable path.
   * 80px ≈ 17% of 480px canvas — wide enough for the 16px-diameter ship
   * to navigate comfortably with lateral margin.
   */
  corridorWidth: 80,
} as const;
