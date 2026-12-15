import Phaser from 'phaser';
import { Stage1Scene } from './scenes/Stage1Scene';

export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 450;

export function createGameConfig(parent: HTMLElement | string): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#1e1b4b',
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
        gravity: { x: 0, y: 1450 },
        debug: false,
      },
    },
    scene: [Stage1Scene],
  };
}

export function createPhaserGame(parent: HTMLElement | string): Phaser.Game {
  return new Phaser.Game(createGameConfig(parent));
}
