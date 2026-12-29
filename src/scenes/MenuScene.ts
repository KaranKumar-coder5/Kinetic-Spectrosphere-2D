import Phaser from 'phaser';
import { PALETTE, SCENES, SPECTRAL_BANDS, WORLD_HEIGHT, WORLD_WIDTH } from '../game/palette';
import { TEXTURES } from '../game/constants';
import { ObservatoryBackdrop } from '../game/observatoryBackdrop';
import type { GameLaunchData } from '../game/types';

export class MenuScene extends Phaser.Scene {
  private backdrop!: ObservatoryBackdrop;
  private previewGraphics!: Phaser.GameObjects.Graphics;
  private prismHalo!: Phaser.GameObjects.Image;
  private elapsed = 0;

  constructor() {
    super(SCENES.MENU);
  }

  public create(): void {
    const cx = WORLD_WIDTH * 0.5;
    const cy = WORLD_HEIGHT * 0.43;

    this.backdrop = new ObservatoryBackdrop(this, cx, cy);
    this.previewGraphics = this.add.graphics().setPosition(cx, cy).setDepth(-10);
    this.prismHalo = this.add
      .image(cx, cy, TEXTURES.GLOW_SOFT)
      .setScale(2.8)
      .setTint(0xfff1c9)
      .setAlpha(0.24)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-15);

    // Subtle eyebrow tagline
    this.add
      .text(cx, 72, 'WIND-POWERED KINETIC OBSERVATORY', {
        fontSize: '14px',
        color: PALETTE.textGold,
        letterSpacing: 6,
        fontFamily: "'Segoe UI', system-ui, sans-serif",
      })
      .setOrigin(0.5);

    // Main title
    this.add
      .text(cx, 118, 'KINETIC SPECTROSPHERE', {
        fontSize: '50px',
        fontStyle: 'bold',
        color: PALETTE.textPrimary,
        letterSpacing: 4,
        shadow: {
          offsetX: 0,
          offsetY: 4,
          color: '#050814',
          blur: 18,
          fill: true,
        },
      })
      .setOrigin(0.5);

    // Decorative gold divider under title
    const div = this.add.graphics();
    div.lineStyle(1.5, PALETTE.astrolabeGold, 0.55);
    div.lineBetween(cx - 210, 152, cx + 210, 152);
    div.fillStyle(PALETTE.brassHighlight, 0.9);
    div.fillCircle(cx, 152, 3.5);

    // Objective blurb near bottom above buttons
    this.add
      .text(
        cx,
        526,
        'Crank the Spectrosphere to disperse starlight through coupled puzzle rings.\nAlign absorption lines with elemental locks before stalling gust lulls overwhelm the stage.',
        {
          fontSize: '15px',
          color: PALETTE.textMuted,
          align: 'center',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5);

    // Primary Play button + Level 2 direct launch
    this.createButton(cx - 125, 608, 224, 52, 'PLAY LEVEL 1', 'Equinox Relay', 0, true);
    this.createButton(cx + 125, 608, 224, 52, 'LEVEL 2', 'Zenith Harmonics', 1, false);

    // Compact controls legend
    this.add
      .text(
        cx,
        676,
        'A / D or Drag Crank to Spin   •   1 / 2 Toggle Gear Clutch   •   R Restart   •   Esc Pause',
        {
          fontSize: '12px',
          color: '#798db8',
          letterSpacing: 1.2,
        },
      )
      .setOrigin(0.5);

    this.cameras.main.fadeIn(420, 4, 6, 15);
  }

  private createButton(
    x: number,
    y: number,
    w: number,
    h: number,
    title: string,
    subtitle: string,
    levelIndex: number,
    primary: boolean,
  ): void {
    const container = this.add.container(x, y);
    const bg = this.add.graphics();

    const drawState = (hover: boolean) => {
      bg.clear();
      const fill = primary
        ? hover
          ? 0x2c3c6e
          : 0x1d2952
        : hover
          ? 0x1c2747
          : 0x121933;
      const border = primary
        ? hover
          ? PALETTE.brassHighlight
          : PALETTE.astrolabeGold
        : hover
          ? 0x9ab4e8
          : 0x5c72a3;
      bg.fillStyle(fill, 0.92);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 8);
      bg.lineStyle(primary ? 2 : 1.5, border, hover ? 1 : 0.78);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 8);
    };
    drawState(false);

    const titleText = this.add
      .text(0, -8, title, {
        fontSize: '15px',
        fontStyle: 'bold',
        color: primary ? PALETTE.textPrimary : '#d4e1fb',
        letterSpacing: 2,
      })
      .setOrigin(0.5);

    const subText = this.add
      .text(0, 12, subtitle, {
        fontSize: '11px',
        color: primary ? PALETTE.textGold : '#8ea3ce',
        letterSpacing: 1,
      })
      .setOrigin(0.5);

    container.add([bg, titleText, subText]);

    const hit = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => {
      drawState(true);
      this.tweens.add({ targets: container, scaleX: 1.03, scaleY: 1.03, duration: 120 });
    });
    hit.on('pointerout', () => {
      drawState(false);
      this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 120 });
    });
    hit.on('pointerdown', () => {
      const data: GameLaunchData = { levelIndex };
      this.cameras.main.fadeOut(280, 4, 6, 15);
      this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        this.scene.start(SCENES.GAME, data);
      });
    });
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;
    this.backdrop.update(dt, 0);
    this.drawSpectrospherePreview(this.elapsed);
  }

  private drawSpectrospherePreview(t: number): void {
    const g = this.previewGraphics;
    g.clear();

    // Incoming white starlight beam from left aperture
    g.lineStyle(10, PALETTE.starlightHalo, 0.14);
    g.lineBetween(-360, 0, -28, 0);
    g.lineStyle(3.2, PALETTE.starlightCore, 0.85);
    g.lineBetween(-360, 0, -22, 0);

    // Dispersed spectral fan rays with dark absorption notch hints
    const bands = Object.values(SPECTRAL_BANDS);
    bands.forEach((band, i) => {
      const baseAngle = (i - 2) * 0.24 + Math.sin(t * 0.75 + i * 0.6) * 0.04;
      const len = 188;
      const ex = Math.cos(baseAngle) * len;
      const ey = Math.sin(baseAngle) * len;

      // Soft bloom pass
      g.lineStyle(9, band.color, 0.18);
      g.lineBetween(24 * Math.cos(baseAngle), 24 * Math.sin(baseAngle), ex, ey);
      // Core band pass
      g.lineStyle(3, band.color, 0.85);
      g.lineBetween(24 * Math.cos(baseAngle), 24 * Math.sin(baseAngle), ex, ey);

      // Tiny dark absorption notches along each beam
      for (const n of band.absorptionNotches) {
        const dist = 48 + n * (len - 62);
        const nx = Math.cos(baseAngle) * dist;
        const ny = Math.sin(baseAngle) * dist;
        const px = -Math.sin(baseAngle) * 4.5;
        const py = Math.cos(baseAngle) * 4.5;
        g.lineStyle(2.4, 0x050814, 0.95);
        g.lineBetween(nx - px, ny - py, nx + px, ny + py);
      }
    });

    // Outer counter-rotating brass ring with degree ticks
    const rOuter = 132;
    g.lineStyle(5, PALETTE.brassShadow, 0.85);
    g.strokeCircle(0, 0, rOuter);
    g.lineStyle(2, PALETTE.astrolabeGold, 0.9);
    g.strokeCircle(0, 0, rOuter);
    for (let i = 0; i < 24; i++) {
      const a = -t * 0.35 + (i / 24) * Math.PI * 2;
      const r1 = i % 3 === 0 ? rOuter - 10 : rOuter - 5;
      g.lineStyle(i % 3 === 0 ? 2 : 1, PALETTE.brassHighlight, i % 3 === 0 ? 0.85 : 0.45);
      g.lineBetween(Math.cos(a) * r1, Math.sin(a) * r1, Math.cos(a) * (rOuter + 5), Math.sin(a) * (rOuter + 5));
    }

    // Inner rotating gear ring
    const rInner = 84;
    g.lineStyle(4, PALETTE.brassMid, 0.9);
    g.strokeCircle(0, 0, rInner);
    for (let i = 0; i < 16; i++) {
      const a = t * 0.55 + (i / 16) * Math.PI * 2;
      g.lineStyle(4, PALETTE.astrolabeGold, 0.72);
      g.lineBetween(Math.cos(a) * (rInner - 2), Math.sin(a) * (rInner - 2), Math.cos(a) * (rInner + 10), Math.sin(a) * (rInner + 10));
    }

    // Central prism triangle & luminous core
    const pr = 36;
    const triPoints: Phaser.Types.Math.Vector2Like[] = [];
    for (let i = 0; i < 3; i++) {
      const a = t * 0.25 + (i * Math.PI * 2) / 3;
      triPoints.push({ x: Math.cos(a) * pr, y: Math.sin(a) * pr });
    }
    g.fillStyle(PALETTE.glassTint, 0.22);
    g.fillPoints(triPoints, true);
    g.lineStyle(2.4, PALETTE.starlightCore, 0.92);
    g.strokePoints(triPoints, true);

    g.fillStyle(PALETTE.starlightCore, 0.95);
    g.fillCircle(0, 0, 8);

    this.prismHalo.setAlpha(0.2 + Math.sin(t * 2.1) * 0.05);
  }
}
