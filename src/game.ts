import { TICK_RATE, CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';
import { InputManager } from './input';
import { AudioManager } from './audio';
import { VFXManager } from './vfx';
import { physicsTick, createShip } from './physics';
import { SpatialGrid, checkTriangleCollision, checkLanding, checkOutOfBounds } from './collision';
import { generateLevel } from './generation';
import { calculateLandingScore } from './scoring';
import { clearScreen, drawTriangles, drawLandingPad, drawShip } from './renderer';
import { drawHUD } from './hud';
import type { Ship, Level, GamePhase } from './types';

/** Collision grid dimensions per architecture spec */
const GRID_COLS = 4;
const GRID_ROWS = 8;
const SPAWN_X = CANVAS_WIDTH / 2;
const SPAWN_Y = 40;

/** Seconds to wait before auto-advancing after landing */
const LANDED_AUTO_ADVANCE = 2.0;

export class Game {
  private ctx: CanvasRenderingContext2D;
  private input: InputManager;
  private audio: AudioManager;
  private lastTime = 0;
  private accumulator = 0;
  private phase: GamePhase = 'menu';
  private prevPhase: GamePhase = 'menu';
  private ship: Ship;
  private level: Level | null = null;
  private grid: SpatialGrid;
  private score = 0;
  private levelNumber = 1;
  private rafId = 0;
  private elapsed = 0;
  private stateTimer = 0;
  private menuTime = 0;
  private wasThrusting = false;
  private escWasHeld = false;
  private vfx: VFXManager;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not available');
    this.ctx = ctx;
    this.input = new InputManager();
    this.audio = new AudioManager({ masterVolume: 0.7, enableAudio: true });
    this.ship = createShip(SPAWN_X, SPAWN_Y);
    this.grid = new SpatialGrid(GRID_COLS, GRID_ROWS);
    this.vfx = new VFXManager();
    this.vfx.generateStarfield();
  }

  private startLevel(): void {
    const seed = Date.now() + this.levelNumber;
    this.level = generateLevel(this.levelNumber, seed);
    this.grid.build(this.level.triangles);
    this.ship = createShip(SPAWN_X, SPAWN_Y);
    this.elapsed = 0;
    this.phase = 'playing';
    this.input.clear();
    this.vfx.clearParticles();
    this.vfx.generateStarfield();
  }

  start(): void {
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  stop(): void {
    cancelAnimationFrame(this.rafId);
    this.audio.cleanup();
  }

  private loop(timestamp: number): void {
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.25);
    this.lastTime = timestamp;
    this.accumulator += dt;

    while (this.accumulator >= TICK_RATE) {
      this.update(TICK_RATE);
      this.accumulator -= TICK_RATE;
    }

    const alpha = this.accumulator / TICK_RATE;
    this.render(alpha);
    this.rafId = requestAnimationFrame((t) => this.loop(t));
  }

  private update(dt: number): void {
    this.vfx.update(dt);

    // Detect phase changes for audio
    if (this.prevPhase !== this.phase) {
      this.stateTimer = 0;
      switch (this.phase) {
        case 'playing':
          this.audio.playLevelStart();
          break;
        case 'landed':
          this.audio.playSafeLanding();
          this.audio.stopThrust();
          this.audio.stopProxWarning();
          this.audio.stopFuelLow();
          if (this.level) {
            const pad = this.level.pad;
            this.vfx.spawnLandingBurst(pad.x, pad.y, pad.width);
          }
          break;
        case 'crashed':
          this.audio.playCrash();
          this.audio.stopThrust();
          this.audio.stopProxWarning();
          this.audio.stopFuelLow();
          this.vfx.spawnCrashDebris(this.ship.pos.x, this.ship.pos.y);
          break;
      }
      this.prevPhase = this.phase;
    }

    // Escape toggle: playing ↔ paused (edge-triggered, not held)
    const escHeld = this.input.isHeld('Escape');
    if (escHeld && !this.escWasHeld) {
      if (this.phase === 'playing') {
        this.phase = 'paused';
        this.audio.stopThrust();
        this.input.clear();
      } else if (this.phase === 'paused') {
        this.phase = 'playing';
        this.input.clear();
      }
    }
    this.escWasHeld = escHeld;

    // Track time in current state (reset happens in phase-change block above)
    this.stateTimer += dt;

    switch (this.phase) {
      case 'menu':
        this.menuTime += dt;
        if (this.input.isHeld('Space')) {
          this.levelNumber = 1;
          this.score = 0;
          this.startLevel();
        }
        break;

      case 'playing': {
        this.elapsed += dt;

        // Audio event handling
        this.updateAudio();

        // Apply physics (gravity, thrust, lateral, fuel, damping, bounds)
        physicsTick(this.ship, this.input, dt);

        // Out-of-bounds — fell below screen
        if (checkOutOfBounds(this.ship)) {
          this.phase = 'crashed';
          this.input.clear();
          break;
        }

        // Triangle collisions via spatial grid
        if (this.level && checkTriangleCollision(this.ship, this.grid)) {
          this.phase = 'crashed';
          this.input.clear();
          break;
        }

        // Landing pad check
        if (this.level) {
          const result = checkLanding(this.ship, this.level.pad);
          if (result === 'landed') {
            const breakdown = calculateLandingScore(this.ship, this.level.pad, this.levelNumber);
            this.score += breakdown.total;
            this.phase = 'landed';
            this.input.clear();
          } else if (result === 'crashed') {
            this.phase = 'crashed';
            this.input.clear();
          }
        }
        break;
      }

      case 'paused':
        // Escape handling is above; no other update needed
        break;

      case 'landed':
        // Auto-advance after timer, or Space to skip
        if (this.input.isHeld('Space') || this.stateTimer >= LANDED_AUTO_ADVANCE) {
          this.levelNumber++;
          this.startLevel();
        }
        break;

      case 'crashed':
        if (this.input.isHeld('Space')) {
          this.phase = 'menu';
          this.input.clear();
        }
        break;
    }
  }

  private updateAudio(): void {
    // Thrust audio
    const isThrustingNow = (this.input.isHeld('ArrowUp') || this.input.isHeld('KeyW')) && this.ship.fuelRemaining > 0;
    if (isThrustingNow && !this.wasThrusting) {
      this.audio.playThrust();
    } else if (!isThrustingNow && this.wasThrusting) {
      this.audio.stopThrust();
    }
    this.wasThrusting = isThrustingNow;
    this.ship.thrusting = isThrustingNow;

    // Lateral movement audio
    const rotateLeft = this.input.isHeld('ArrowLeft') || this.input.isHeld('KeyA');
    const rotateRight = this.input.isHeld('ArrowRight') || this.input.isHeld('KeyD');
    if (rotateLeft) {
      this.audio.playLateralMove(-1);
    } else if (rotateRight) {
      this.audio.playLateralMove(1);
    }

    // Fuel low warning (triggered per frame, but has internal interval logic)
    const fuelPercent = this.ship.fuelRemaining / this.ship.fuelCapacity;
    if (fuelPercent < 0.25) {
      this.audio.playFuelLow(fuelPercent);
    } else {
      this.audio.stopFuelLow();
    }

    // Proximity warning would go here, requires collision detection
    // to calculate distance to nearest obstacle/ground
    // For now, disabled until physics/collision system is in place
  }

  private render(alpha: number): void {
    const { ctx } = this;
    clearScreen(ctx);
    this.vfx.renderStarfield(ctx);

    switch (this.phase) {
      case 'menu': {
        // Title with pulsing glow
        ctx.save();
        const glow = 4 + 3 * Math.sin(this.menuTime * 2);
        ctx.shadowColor = '#E8E8F0';
        ctx.shadowBlur = glow;
        ctx.fillStyle = '#E8E8F0';
        ctx.font = '28px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LANDER', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 40);
        ctx.restore();

        ctx.fillStyle = '#aaa';
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Press SPACE to start', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
        break;
      }

      case 'playing':
        if (this.level) {
          drawTriangles(ctx, this.level.triangles);
          drawLandingPad(ctx, this.level.pad, this.elapsed);
        }
        drawShip(ctx, this.ship, alpha, this.phase, this.elapsed);
        this.vfx.renderParticles(ctx);
        drawHUD(ctx, this.ship, this.levelNumber, this.score, this.elapsed);
        break;

      case 'paused':
        // Render the play area dimmed
        if (this.level) {
          drawTriangles(ctx, this.level.triangles);
          drawLandingPad(ctx, this.level.pad, this.elapsed);
        }
        drawShip(ctx, this.ship, 1, this.phase, this.elapsed);
        drawHUD(ctx, this.ship, this.levelNumber, this.score, this.elapsed);
        // Dim overlay at 70% opacity
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        // Pause text
        ctx.save();
        ctx.shadowColor = '#E8E8F0';
        ctx.shadowBlur = 6;
        ctx.fillStyle = '#E8E8F0';
        ctx.font = '24px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);
        ctx.restore();
        ctx.fillStyle = '#aaa';
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Press ESC to resume', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
        break;

      case 'landed':
        if (this.level) {
          drawTriangles(ctx, this.level.triangles);
          drawLandingPad(ctx, this.level.pad, this.elapsed);
        }
        drawShip(ctx, this.ship, 1, this.phase, this.elapsed);
        this.vfx.renderParticles(ctx);
        ctx.fillStyle = '#00E676';
        ctx.font = '24px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('LANDED!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);
        ctx.font = '14px monospace';
        ctx.fillText(`Score: ${this.score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
        ctx.fillText('Press SPACE to continue', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 50);
        break;

      case 'crashed':
        if (this.level) {
          drawTriangles(ctx, this.level.triangles);
          drawLandingPad(ctx, this.level.pad, this.elapsed);
        }
        drawShip(ctx, this.ship, 1, this.phase, this.elapsed);
        this.vfx.renderParticles(ctx);
        this.vfx.renderScreenFlash(ctx);
        ctx.fillStyle = '#FF1744';
        ctx.font = '24px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CRASHED', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 20);
        ctx.font = '14px monospace';
        ctx.fillText('Press SPACE to retry', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 20);
        break;
    }
  }

  getPhase(): GamePhase {
    return this.phase;
  }

  getShip(): Ship {
    return this.ship;
  }

  getLevel(): Level | null {
    return this.level;
  }

  getScore(): number {
    return this.score;
  }

  getLevelNumber(): number {
    return this.levelNumber;
  }
}
