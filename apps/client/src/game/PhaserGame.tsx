// React-мост к Phaser: создаёт игру при монтировании, уничтожает при
// размонтировании. События Phaser ('match3:update' / 'match3:gameover')
// пробрасываются в React через пропсы; Phaser никогда не ходит в API сам.
import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { createPhaserConfig } from './config';
import type { Match3GameOver, Match3Update } from './scenes/Match3Scene';

interface PhaserGameProps {
  onUpdate: (update: Match3Update) => void;
  onGameOver: (result: Match3GameOver) => void;
}

export function PhaserGame({ onUpdate, onGameOver }: PhaserGameProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  // Колбэки в ref — чтобы игра не пересоздавалась при каждом ре-рендере React.
  const callbacksRef = useRef({ onUpdate, onGameOver });
  callbacksRef.current = { onUpdate, onGameOver };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const game = new Phaser.Game(createPhaserConfig(el));
    const handleUpdate = (update: Match3Update): void => {
      callbacksRef.current.onUpdate(update);
    };
    const handleGameOver = (result: Match3GameOver): void => {
      callbacksRef.current.onGameOver(result);
    };
    game.events.on('match3:update', handleUpdate);
    game.events.on('match3:gameover', handleGameOver);
    return () => {
      game.events.off('match3:update', handleUpdate);
      game.events.off('match3:gameover', handleGameOver);
      game.destroy(true);
    };
  }, []);

  return <div ref={containerRef} className="phaser-game" />;
}
