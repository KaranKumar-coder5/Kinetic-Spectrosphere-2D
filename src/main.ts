import Phaser from 'phaser';
import './style.css';
import { PALETTE, WORLD_HEIGHT, WORLD_WIDTH } from './game/palette';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: WORLD_WIDTH,
  height: WORLD_HEIGHT,
  backgroundColor: PALETTE.bgZenith,
  antialias: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, MenuScene, GameScene],
};

new Phaser.Game(config);
