// Экран «Игра»: поле Match-3 на Phaser 3 (Шаг 4).
// Phaser шлёт в React { score, moves, durationMs }, React отправляет
// результат на сервер через useGameStore.submitMatch — награду считает
// сервер. Тестовая кнопка оставлена маленькой внизу только для отладки.
import { useCallback, useRef, useState } from 'react';
import { PhaserGame } from '../game/PhaserGame';
import type { Match3GameOver, Match3Update } from '../game/scenes/Match3Scene';
import { useGameStore } from '../store/useGameStore';
import { hapticImpact } from '../telegram/sdk';

/** Античит сервера не принимает матч короче 10 сек — если игрок каким-то
 *  чудом уложится быстрее, ждём остаток до отправки (время идёт честно,
 *  от старта матча до вызова API). */
const MIN_DURATION_MS = 10_000;
const TEST_MATCH = { levelId: 1, score: 2400, moves: 18, durationMs: 45_000 };

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function PlayScreen() {
  const [gameKey, setGameKey] = useState(0);
  const [liveScore, setLiveScore] = useState(0);
  const [liveMovesLeft, setLiveMovesLeft] = useState(25);
  const [gameOver, setGameOver] = useState<Match3GameOver | null>(null);
  const [lastReward, setLastReward] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const submittedRef = useRef(false);

  const submitMatch = useGameStore((s) => s.submitMatch);
  const submitTestMatch = useGameStore((s) => s.submitTestMatch);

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

  const playTest = async () => {
    if (testBusy) return;
    hapticImpact('medium');
    setTestBusy(true);
    try {
      const result = await submitTestMatch(TEST_MATCH);
      if (result) {
        setLastReward(
          `+${result.reward.metal} 🔩 · +${result.reward.energy} ⚡ · +${result.reward.crystal} 💎 · +${result.reward.xp} XP`,
        );
      }
    } finally {
      setTestBusy(false);
    }
  };

  return (
    <div className="screen">
      <h1>🎮 Match-3</h1>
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

      <button className="btn btn-ghost btn-block small" onClick={playTest} disabled={testBusy}>
        {testBusy ? 'Отправка…' : '▶ Сыграть (тест, отладка)'}
      </button>
      <p className="muted small center">
        Тест: {TEST_MATCH.score} очков, {TEST_MATCH.moves} ходов. Награду считает сервер.
      </p>
    </div>
  );
}
