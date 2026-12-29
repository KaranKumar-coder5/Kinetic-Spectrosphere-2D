import Phaser from 'phaser';
import { SCENES, WORLD_HEIGHT, WORLD_WIDTH } from '../game/palette';
import { TEXTURES } from '../game/constants';

export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.BOOT);
  }

  public create(): void {
    this.createGlowTexture(TEXTURES.GLOW_SOFT, 128);
    this.createStarTexture(TEXTURES.STAR_DOT, 16);
    this.createSparkTexture(TEXTURES.SPARK, 24);

    // Subtle loading fade right into MenuScene
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, WORLD_HEIGHT);
    this.scene.start(SCENES.MENU);
  }

  private createGlowTexture(key: string, size: number): void {
    if (this.textures.exists(key)) return;
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const r = size / 2;
    const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.55)');
    grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }

  private createStarTexture(key: string, size: number): void {
    if (this.textures.exists(key)) return;
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const r = size / 2;
    const grad = ctx.createRadialGradient(r, r, 0, r, r, r);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    tex.refresh();
  }

  private createSparkTexture(key: string, size: number): void {
    if (this.textures.exists(key)) return;
    const tex = this.textures.createCanvas(key, size, size);
    if (!tex) return;
    const ctx = tex.getContext();
    const c = size / 2;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(c, 1);
    ctx.quadraticCurveTo(c, c, size - 1, c);
    ctx.quadraticCurveTo(c, c, c, size - 1);
    ctx.quadraticCurveTo(c, c, 1, c);
    ctx.quadraticCurveTo(c, c, c, 1);
    ctx.closePath();
    ctx.fill();
    tex.refresh();
  }
}
