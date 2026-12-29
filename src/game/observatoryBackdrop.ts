import Phaser from 'phaser';
import { PALETTE, WORLD_HEIGHT, WORLD_WIDTH } from './palette';
import { TEXTURES } from './constants';

interface TwinkleStar {
  sprite: Phaser.GameObjects.Image;
  baseAlpha: number;
  speed: number;
  phase: number;
}

export class ObservatoryBackdrop {
  private readonly scene: Phaser.Scene;
  private readonly container: Phaser.GameObjects.Container;
  private readonly stars: TwinkleStar[] = [];
  private readonly slowRings: Phaser.GameObjects.Graphics;
  private readonly ambientGlow: Phaser.GameObjects.Image;
  private elapsed = 0;

  constructor(scene: Phaser.Scene, focalX = WORLD_WIDTH * 0.5, focalY = WORLD_HEIGHT * 0.5) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(-50);

    // 1. Deep Twilight gradient sky drawn via canvas texture for silky smoothness
    const skyKey = `obs_sky_${Math.round(focalX)}_${Math.round(focalY)}`;
    if (!scene.textures.exists(skyKey)) {
      const tex = scene.textures.createCanvas(skyKey, WORLD_WIDTH, WORLD_HEIGHT);
      if (tex) {
        const ctx = tex.getContext();
        const lin = ctx.createLinearGradient(0, 0, 0, WORLD_HEIGHT);
        lin.addColorStop(0, '#060917');
        lin.addColorStop(0.52, '#0e1633');
        lin.addColorStop(1, '#151f42');
        ctx.fillStyle = lin;
        ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

        // Soft twilight nebula bloom centered behind the sculpture
        const rad = ctx.createRadialGradient(focalX, focalY, 24, focalX, focalY, 560);
        rad.addColorStop(0, 'rgba(66, 102, 186, 0.28)');
        rad.addColorStop(0.42, 'rgba(42, 64, 128, 0.14)');
        rad.addColorStop(1, 'rgba(6, 9, 23, 0)');
        ctx.fillStyle = rad;
        ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

        // Subtle warm amber horizon whisper
        const warm = ctx.createRadialGradient(focalX - 360, WORLD_HEIGHT + 60, 10, focalX - 360, WORLD_HEIGHT + 60, 480);
        warm.addColorStop(0, 'rgba(217, 179, 108, 0.11)');
        warm.addColorStop(1, 'rgba(217, 179, 108, 0)');
        ctx.fillStyle = warm;
        ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

        tex.refresh();
      }
    }
    this.container.add(scene.add.image(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, skyKey));

    // 2. Twinkling starfield (seeded deterministically for clean visual balance)
    const starCount = 115;
    let seed = 48271;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < starCount; i++) {
      const x = rand() * WORLD_WIDTH;
      const y = rand() * WORLD_HEIGHT;
      const scale = 0.22 + rand() * 0.65;
      const baseAlpha = 0.25 + rand() * 0.62;
      const tintPick = rand();
      const tint =
        tintPick > 0.82 ? 0xffe6b3 : tintPick > 0.55 ? 0xd9ecff : 0xffffff;

      const star = scene.add
        .image(x, y, TEXTURES.STAR_DOT)
        .setScale(scale)
        .setAlpha(baseAlpha)
        .setTint(tint);
      this.container.add(star);

      this.stars.push({
        sprite: star,
        baseAlpha,
        speed: 0.7 + rand() * 2.1,
        phase: rand() * Math.PI * 2,
      });
    }

    // 3. Static celestial astrolabe architecture
    const grid = scene.add.graphics();
    grid.lineStyle(1, PALETTE.astrolabeLine, 0.16);
    const radii = [165, 255, 345, 440, 540];
    for (const r of radii) {
      grid.strokeCircle(focalX, focalY, r);
    }

    // Radial degree ticks on outer dome ring
    for (let deg = 0; deg < 360; deg += 5) {
      const rad = Phaser.Math.DegToRad(deg);
      const isMajor = deg % 30 === 0;
      const isMid = deg % 15 === 0;
      const rIn = isMajor ? 330 : isMid ? 337 : 341;
      const rOut = 348;
      grid.lineStyle(isMajor ? 1.5 : 1, isMajor ? PALETTE.astrolabeGold : PALETTE.astrolabeLine, isMajor ? 0.28 : 0.14);
      grid.beginPath();
      grid.moveTo(focalX + Math.cos(rad) * rIn, focalY + Math.sin(rad) * rIn);
      grid.lineTo(focalX + Math.cos(rad) * rOut, focalY + Math.sin(rad) * rOut);
      grid.strokePath();
    }

    // Subtle meridian crosshairs
    grid.lineStyle(1, PALETTE.astrolabeLine, 0.11);
    grid.lineBetween(0, focalY, WORLD_WIDTH, focalY);
    grid.lineBetween(focalX, 0, focalX, WORLD_HEIGHT);

    // Corner observatory brass framing brackets
    const m = 22;
    const len = 34;
    grid.lineStyle(2, PALETTE.astrolabeGold, 0.42);
    const corners: Array<[number, number, number, number]> = [
      [m, m, 1, 1],
      [WORLD_WIDTH - m, m, -1, 1],
      [m, WORLD_HEIGHT - m, 1, -1],
      [WORLD_WIDTH - m, WORLD_HEIGHT - m, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      grid.beginPath();
      grid.moveTo(cx, cy + sy * len);
      grid.lineTo(cx, cy);
      grid.lineTo(cx + sx * len, cy);
      grid.strokePath();
      grid.fillStyle(PALETTE.brassHighlight, 0.55);
      grid.fillCircle(cx + sx * 6, cy + sy * 6, 2);
    }
    this.container.add(grid);

    // 4. Slowly rotating brass compass arc overlay
    this.slowRings = scene.add.graphics();
    this.slowRings.setPosition(focalX, focalY);
    this.slowRings.lineStyle(1.4, PALETTE.astrolabeGold, 0.18);
    this.slowRings.beginPath();
    this.slowRings.arc(0, 0, 298, -0.5, 1.15);
    this.slowRings.strokePath();
    this.slowRings.beginPath();
    this.slowRings.arc(0, 0, 298, Math.PI - 0.65, Math.PI + 0.9);
    this.slowRings.strokePath();
    this.slowRings.lineStyle(1, PALETTE.windCyan, 0.12);
    this.slowRings.beginPath();
    this.slowRings.arc(0, 0, 392, 0.4, 2.2);
    this.slowRings.strokePath();
    this.slowRings.beginPath();
    this.slowRings.arc(0, 0, 392, Math.PI + 0.3, Math.PI + 1.9);
    this.slowRings.strokePath();
    this.container.add(this.slowRings);

    // 5. Breathing halo behind focal sculpture
    this.ambientGlow = scene.add
      .image(focalX, focalY, TEXTURES.GLOW_SOFT)
      .setScale(5.2)
      .setTint(0x4b74c9)
      .setAlpha(0.14)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.container.add(this.ambientGlow);
  }

  public update(dtSeconds: number, lullFactor = 0): void {
    this.elapsed += dtSeconds;
    this.slowRings.rotation += dtSeconds * (0.045 * (1 - lullFactor * 0.7));

    // Ambient halo cools/dims gently during gust lulls
    const pulse = 0.12 + Math.sin(this.elapsed * 1.4) * 0.025;
    this.ambientGlow.setAlpha(Math.max(0.05, pulse * (1 - lullFactor * 0.45)));
    this.ambientGlow.setTint(lullFactor > 0.35 ? 0xd98a36 : 0x4b74c9);

    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const twinkle = 0.65 + 0.35 * Math.sin(this.elapsed * s.speed + s.phase);
      s.sprite.setAlpha(s.baseAlpha * twinkle);
    }
  }

  public destroy(): void {
    this.scene.children.remove(this.container);
    this.container.destroy(true);
  }
}
