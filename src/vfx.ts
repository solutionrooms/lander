import { CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface Star {
  x: number;
  y: number;
  brightness: number;
  size: number;
}

export class VFXManager {
  private particles: Particle[] = [];
  private stars: Star[] = [];
  private screenFlashTime = 0;

  generateStarfield(): void {
    this.stars = [];
    const count = 80 + Math.floor(Math.random() * 40);
    for (let i = 0; i < count; i++) {
      this.stars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        brightness: 0.15 + Math.random() * 0.4,
        size: Math.random() < 0.85 ? 1 : 1.5,
      });
    }
  }

  spawnCrashDebris(x: number, y: number): void {
    const colors = ['#E8E8F0', '#F0A0A0', '#FF6666', '#FF1744'];
    for (let i = 0; i < 14; i++) {
      const angle = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.5;
      const speed = 50 + Math.random() * 120;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 30,
        life: 0.8 + Math.random() * 0.4,
        maxLife: 1.2,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: 4 + Math.random() * 8,
      });
    }
    this.screenFlashTime = 0.1;
  }

  spawnLandingBurst(padX: number, padY: number, padWidth: number): void {
    const cx = padX + padWidth / 2;
    for (let i = 0; i < 12; i++) {
      const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
      const speed = 25 + Math.random() * 55;
      this.particles.push({
        x: cx + (Math.random() - 0.5) * padWidth * 0.6,
        y: padY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        color: '#00E676',
        size: 2 + Math.random() * 2,
      });
    }
  }

  update(dt: number): void {
    if (this.screenFlashTime > 0) {
      this.screenFlashTime = Math.max(0, this.screenFlashTime - dt);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 20 * dt; // slight gravity on particles
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  renderStarfield(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const star of this.stars) {
      ctx.globalAlpha = star.brightness;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.restore();
  }

  renderParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      const angle = Math.atan2(p.vy, p.vx);
      const halfLen = p.size / 2;
      ctx.beginPath();
      ctx.moveTo(
        p.x - Math.cos(angle) * halfLen,
        p.y - Math.sin(angle) * halfLen,
      );
      ctx.lineTo(
        p.x + Math.cos(angle) * halfLen,
        p.y + Math.sin(angle) * halfLen,
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  renderScreenFlash(ctx: CanvasRenderingContext2D): void {
    if (this.screenFlashTime > 0) {
      ctx.save();
      ctx.globalAlpha = (this.screenFlashTime / 0.1) * 0.35;
      ctx.fillStyle = '#FF1744';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.restore();
    }
  }

  hasActiveEffects(): boolean {
    return this.particles.length > 0 || this.screenFlashTime > 0;
  }

  clearParticles(): void {
    this.particles = [];
    this.screenFlashTime = 0;
  }
}
