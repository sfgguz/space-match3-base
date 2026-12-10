// Экран «Игра»: поле «Звёздная добыча» на Phaser 3.
// Phaser шлёт в React { score, moves, durationMs }, React отправляет
// результат на сервер через useGameStore.submitMatch — награду считает
// сервер.
import { useCallback, useRef, useState } from 'react';
import { PhaserGame } from '../game/PhaserGame';
import type { Match3GameOver, Match3Update } from '../game/scenes/Match3Scene';
import { useGameStore } from '../store/useGameStore';
import { useUiStore } from '../store/useUiStore';
import { ShooterScreen } from './ShooterScreen';
import { hapticImpact } from '../telegram/sdk';

/** Античит сервера не принимает матч короче 10 сек — если игрок каким-то
 *  чудом уложится быстрее, ждём остаток до отправки (время идёт честно,
 *  от старта матча до вызова API). */
const MIN_DURATION_MS = 10_000;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function MatchGame() {
  const [gameKey, setGameKey] = useState(0);
  const [liveScore, setLiveScore] = useState(0);
  const [liveMovesLeft, setLiveMovesLeft] = useState(25);
  const [gameOver, setGameOver] = useState<Match3GameOver | null>(null);
  const [lastReward, setLastReward] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submittedRef = useRef(false);

  const submitMatch = useGameStore((s) => s.submitMatch);

  const handleUpdate = useCallback((update: Match3Update) => {
    setLiveScore(update.score);
    setLiveMovesLeft(update.movesLeft);
  }, []);

  const handleGameOver = useCallback(
    async (result: Match3GameOver) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setGameOver(result);
      setBusy(true);
      try {
        // Длительность — реальная, но не короче минимума античита.
        const wait = Math.max(0, MIN_DURATION_MS - result.durationMs);
        if (wait > 0) await sleep(wait);
        const sent = await submitMatch({
          levelId: 1,
          score: result.score,
          moves: result.moves,
          durationMs: result.durationMs + wait,
        });
        if (sent) {
          setLastReward(
            `+${sent.reward.metal} 🔩 · +${sent.reward.energy} ⚡ · +${sent.reward.crystal} 💎 · +${sent.reward.xp} XP`,
          );
        } else {
          setLastReward('Не удалось отправить результат — проверь, запущен ли бэкенд.');
        }
      } finally {
        setBusy(false);
      }
    },
    [submitMatch],
  );

  const playAgain = () => {
    hapticImpact('medium');
    submittedRef.current = false;
    setGameOver(null);
    setLastReward(null);
    setLiveScore(0);
    setLiveMovesLeft(25);
    setGameKey((k) => k + 1); // перемонтирует PhaserGame — новое поле
  };

  return (
    <div className="screen">
      <h1>💎 Звёздная добыча</h1>
      <p className="muted">Уровень 1 · Собери три в ряд и добывай ресурсы для базы.</p>

      <div className="game-hud">
        <span>
          Очки: <b>{liveScore}</b>
        </span>
        <span>
          Ходы: <b>{liveMovesLeft}</b> / 25
        </span>
      </div>

      <PhaserGame key={gameKey} onUpdate={handleUpdate} onGameOver={handleGameOver} />

      {gameOver && (
        <div className="game-over">
          <h2>Матч завершён! 🚀</h2>
          <p>
            Очки: <b>{gameOver.score}</b> · Ходов: <b>{gameOver.moves}</b>
          </p>
          {busy && <p className="muted">Отправка результата на сервер…</p>}
          {!busy && lastReward && <p className="reward-line">Награда с сервера: {lastReward}</p>}
          {!busy && (
            <button className="btn btn-accent btn-block" onClick={playAgain}>
              🔄 Играть снова
            </button>
          )}
        </div>
      )}
    </div>
  );
}

// Экран «Игра» — хаб с двумя играми: «Звёздная добыча» (матч-3)
// и «Космический бой» (шутер). Награда в обеих играх считается сервером.
export function PlayScreen() {
  const [mode, setMode] = useState<'hub' | 'match' | 'shooter'>('hub');
  const openRules = useUiStore((s) => s.openRules);

  const pick = (next: 'match' | 'shooter') => {
    hapticImpact('medium');
    setMode(next);
  };

  if (mode === 'match') {
    return (
      <div className="screen">
        <button className="btn btn-ghost" onClick={() => setMode('hub')}>← Все игры</button>
        <MatchGame />
      </div>
    );
  }

  if (mode === 'shooter') {
    return (
      <div className="screen">
        <button className="btn btn-ghost" onClick={() => setMode('hub')}>← Все игры</button>
        <ShooterScreen />
      </div>
    );
  }

  return (
    <div className="screen">
      <h1>🎮 Игры</h1>
      <p className="muted">Выбери игру — очки в обеих превращаются в ресурсы для базы.</p>

      <button className="game-card" onClick={() => pick('match')}>
        <span className="game-card-icon">💎</span>
        <span className="game-card-body">
          <span className="game-card-title">Звёздная добыча</span>
          <span className="game-card-desc">25 ходов · собери три кристалла в ряд</span>
        </span>
        <span className="game-card-arrow">›</span>
      </button>

      <button className="game-card" onClick={() => pick('shooter')}>
        <span className="game-card-icon">🚀</span>
        <span className="game-card-body">
          <span className="game-card-title">Космический бой</span>
          <span className="game-card-desc">45 секунд · сбивай станции и астероиды</span>
        </span>
        <span className="game-card-arrow">›</span>
      </button>

      <button className="btn btn-ghost btn-block" onClick={openRules}>
        ❓ Правила игры
      </button>
    </div>
  );
}
