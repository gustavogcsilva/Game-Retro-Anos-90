import Phaser from 'phaser';
import { STANDARD_GRAVITY_Y } from './characters';
import { BonusKombiScene } from './scenes/BonusKombiScene';
import { Stage1Scene } from './scenes/Stage1Scene';

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export function createGameConfig(parent: HTMLElement | string): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#0e7490',
    pixelArt: true,
    antialias: false,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
      width: GAME_WIDTH,
      height: GAME_HEIGHT,
    },
    physics: {
      default: 'arcade',
      arcade: {
        gravity: { x: 0, y: STANDARD_GRAVITY_Y },
        debug: false,
      },
    },
    scene: [Stage1Scene, BonusKombiScene],
  };
}

export function createPhaserGame(parent: HTMLElement | string): Phaser.Game {
  return new Phaser.Game(createGameConfig(parent));
}
