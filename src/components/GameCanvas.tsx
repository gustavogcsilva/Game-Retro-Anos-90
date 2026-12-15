import { useEffect, useRef } from 'react';
import type Phaser from 'phaser';
import { createPhaserGame } from '../game/gameConfig';

export function GameCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || gameRef.current) return;

    const game = createPhaserGame(container);
    gameRef.current = game;

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      id="game-container"
      ref={containerRef}
      className="h-full w-full overflow-hidden bg-indigo-950"
    />
  );
}
