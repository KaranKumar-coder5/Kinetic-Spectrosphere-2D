import Phaser from 'phaser';
import { PALETTE, SCENES, WORLD_HEIGHT, WORLD_WIDTH } from '../game/palette';
import { ObservatoryBackdrop } from '../game/observatoryBackdrop';
import type { GameLaunchData } from '../game/types';

export class GameScene extends Phaser.Scene {
  private backdrop!: ObservatoryBackdrop;
  private levelIndex = 0;

  constructor() {
    super(SCENES.GAME);
  }

  public init(data?: GameLaunchData): void {
    this.levelIndex = data?.levelIndex ?? 0;
  }

  public create(): void {
    const cx = WORLD_WIDTH * 0.5;
    const cy = WORLD_HEIGHT * 0.5;

    this.backdrop = new ObservatoryBackdrop(this, cx, cy);

    const levelTitle = this.levelIndex === 1 ? 'LEVEL 2 — ZENITH HARMONICS' : 'LEVEL 1 — EQUINOX RELAY';

    this.add
      .text(cx, 54, levelTitle, {
        fontSize: '20px',
        fontStyle: 'bold',
        color: PALETTE.textGold,
        letterSpacing: 3,
      })
      .setOrigin(0.5);

    this.add
      .text(
        cx,
        cy,
        'Observatory Stage Ready\nPhase 2 adds Momentum Crank, Coupled Brass Gears & Clutch Coupling.',
        {
          fontSize: '18px',
          color: PALETTE.textPrimary,
          align: 'center',
          lineSpacing: 10,
        },
      )
      .setOrigin(0.5);

    // Subtle mounting ring preview
    const preview = this.add.graphics();
    preview.lineStyle(2, PALETTE.astrolabeGold, 0.45);
    preview.strokeCircle(cx, cy, 180);
    preview.lineStyle(1, PALETTE.astrolabeLine, 0.35);
    preview.strokeCircle(cx, cy, 225);

    const backBtn = this.add
      .text(cx, WORLD_HEIGHT - 64, '← Back to Observatory Menu  (Esc)', {
        fontSize: '14px',
        color: PALETTE.textMuted,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    backBtn.on('pointerover', () => backBtn.setColor(PALETTE.textGold));
    backBtn.on('pointerout', () => backBtn.setColor(PALETTE.textMuted));
    backBtn.on('pointerdown', () => this.returnToMenu());

    this.input.keyboard?.on('keydown-ESC', () => this.returnToMenu());
    this.cameras.main.fadeIn(320, 4, 6, 15);
  }

  private returnToMenu(): void {
    this.cameras.main.fadeOut(240, 4, 6, 15);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENES.MENU);
    });
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.backdrop.update(dt, 0);
  }
}
