/** 2D vector */
export interface Vec2 {
  x: number;
  y: number;
}

/** Triangle obstacle defined by three vertices */
export interface Triangle {
  a: Vec2;
  b: Vec2;
  c: Vec2;
}

/** Ship state — the player-controlled lander */
export interface Ship {
  pos: Vec2;
  vel: Vec2;
  /** Previous-frame position for render interpolation */
  prevPos: Vec2;
  /** Collision radius in pixels */
  radius: number;
  /** Maximum fuel capacity */
  fuelCapacity: number;
  /** Fuel consumed per second of thrust */
  fuelConsumptionRate: number;
  /** Current fuel remaining */
  fuelRemaining: number;
  /** Whether thrust is currently active */
  thrusting: boolean;
}

/** Landing pad at the bottom of the play area */
export interface LandingPad {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** A generated level */
export interface Level {
  /** Level number (1-based) */
  number: number;
  /** Triangle obstacles */
  triangles: Triangle[];
  /** Landing pad */
  pad: LandingPad;
  /** PRNG seed used to generate this level */
  seed: number;
}

/** Game state machine phases */
export type GamePhase = 'menu' | 'playing' | 'paused' | 'landed' | 'crashed';
