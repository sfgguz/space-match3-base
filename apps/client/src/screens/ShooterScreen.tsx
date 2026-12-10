// «Космический бой»: шутер на canvas 2D, без Phaser.
// Корабль внизу следует за пальцем/мышью, стреляет сам.
// Враги летят сверху: станция 🛰️ (2 HP) и астероид ☄️ (1 HP).
// Раунд — 45 секунд, 3 жизни. Сбитый враг = 100 очков.
// Результат уходит на сервер через useGameStore.submitMatch
// (levelId 2) — награду считает сервер, как в «Звёздной добыче».
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { hapticImpact } from '../telegram/sdk';

const W = 480;
const H = 560;
const ROUND_MS = 45_000;
const MIN_DURATION_MS = 10_000;
const MAX_LIVES = 3;
const FIRE_MS = 350;
const POINTS_PER_KILL = 100;

interface Bullet {
  x: number;
  y: number;
}
interface Enemy {
  x: number;
  y: number;
  vy: number;
  hp: number;
  kind: 'station' | 'asteroid';
  r: number;
  wobble: number;
  phase: number;
}
interface Star {
  x: number;
  y: number;
  r: number;
}

interface GameState {
  running: boolean;
  startedAt: number;
  elapsedMs: number;
  lastFire: number;
  lastSpawn: number;
  destroyed: number;
  score: number;
  lives: number;
  flashUntil: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function ShooterScreen() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const submitMatch = useGameStore((s) => s.submitMatch);

  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(45);
  const [lives, setLives] = useState(MAX_LIVES);
  const [phase, setPhase] = useState<'playing' | 'over'>('playing');
  const [lastReward, setLastReward] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const stateRef = useRef<GameState>({
    running: true,
    startedAt: performance.now(),
    elapsedMs: 0,
    lastFire: 0,
    lastSpawn: 0,
    destroyed: 0,
    score: 0,
    lives: MAX_LIVES,
    flashUntil: 0,
  });
  const shipRef = useRef({ x: W / 2, y: H - 70, tx: W / 2, ty: H - 70 });
  const bulletsRef = useRef<Bullet[]>([]);
  const enemiesRef = useRef<Enemy[]>([]);
  const starsRef = useRef<Star[]>(
    Array.from({ length: 70 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.6 + 0.4,
    })),
  );
  const submittedRef = useRef(false);
  const hudRef = useRef({ score: -1, timeLeft: -1, lives: -1 });

  const finishRound = useCallback(async () => {
    const st = stateRef.current;
    if (submittedRef.current) return;
    submittedRef.current = true;
    st.running = false;
    setPhase('over');
    const durationMs = Math.round(st.elapsedMs);
    const destroyed = st.destroyed;
    const finalScore = Math.min(100_000, destroyed * POINTS_PER_KILL);
    setBusy(true);
    try {
      const wait = Math.max(0, MIN_DURATION_MS - durationMs);
      if (wait > 0) await sleep(wait);
      const sent = await submitMatch({
        levelId: 2,
        score: finalScore,
        moves: Math.min(50, Math.max(1, destroyed)),
        durationMs: durationMs + wait,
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
  }, [submitMatch]);

  const finishRef = useRef(finishRound);
  finishRef.current = finishRound;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let lastTs = performance.now();

    const spawnEnemy = (elapsedSec: number) => {
      const isStation = Math.random() < 0.4;
      const speed = 70 + elapsedSec * 3;
      enemiesRef.current.push({
        x: 30 + Math.random() * (W - 60),
        y: -30,
        vy: isStation ? speed * 0.8 : speed * 1.2,
        hp: isStation ? 2 : 1,
        kind: isStation ? 'station' : 'asteroid',
        r: isStation ? 26 : 18,
        wobble: 20 + Math.random() * 25,
        phase: Math.random() * Math.PI * 2,
      });
    };

    const draw = (now: number) => {
      // Тёмный космос со звёздами.
      ctx.fillStyle = '#0b1026';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ffffff';
      for (const s of starsRef.current) {
        ctx.globalAlpha = 0.4 + 0.6 * ((s.x + s.y) % 10) / 10;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Пули.
      ctx.fillStyle = '#22d3ee';
      for (const b of bulletsRef.current) {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Враги.
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const e of enemiesRef.current) {
        ctx.font = e.kind === 'station' ? '34px sans-serif' : '28px sans-serif';
        ctx.fillText(e.kind === 'station' ? '🛰️' : '☄️', e.x, e.y);
        if (e.hp > 1) {
          ctx.fillStyle = '#ff5c7a';
          ctx.font = 'bold 13px sans-serif';
          ctx.fillText('♥♥', e.x, e.y - e.r - 8);
          ctx.fillStyle = '#22d3ee';
        }
      }

      // Корабль.
      const ship = shipRef.current;
      ctx.font = '38px sans-serif';
      ctx.fillText('🚀', ship.x, ship.y);

      // Вспышка при потере жизни.
      if (now < stateRef.current.flashUntil) {
        ctx.fillStyle = 'rgba(255, 92, 122, 0.25)';
        ctx.fillRect(0, 0, W, H);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const st = stateRef.current;
      if (!st.running) {
        draw(now);
        raf = requestAnimationFrame(tick);
        return;
      }
      st.elapsedMs = now - st.startedAt;
      const elapsedSec = st.elapsedMs / 1000;

      // Конец раунда по времени.
      if (st.elapsedMs >= ROUND_MS || st.lives <= 0) {
        st.elapsedMs = Math.min(st.elapsedMs, ROUND_MS);
        draw(now);
        raf = requestAnimationFrame(tick);
        void finishRef.current();
        return;
      }

      // Корабль плавно следует за целью.
      const ship = shipRef.current;
      ship.x += (ship.tx - ship.x) * 0.35;
      ship.y += (ship.ty - ship.y) * 0.35;

      // Автострельба.
      if (now - st.lastFire >= FIRE_MS) {
        st.lastFire = now;
        bulletsRef.current.push({ x: ship.x, y: ship.y - 26 });
      }

      // Спавн врагов: чем дольше раунд, тем чаще.
      const spawnInterval = Math.max(450, 950 - elapsedSec * 12);
      if (now - st.lastSpawn >= spawnInterval) {
        st.lastSpawn = now;
        spawnEnemy(elapsedSec);
      }

      // Пули летят вверх.
      for (const b of bulletsRef.current) b.y -= 520 * dt;
      bulletsRef.current = bulletsRef.current.filter((b) => b.y > -10);

      // Враги летят вниз, слегка покачиваясь.
      for (const e of enemiesRef.current) {
        e.y += e.vy * dt;
        e.x += Math.sin(e.phase + elapsedSec * 2) * e.wobble * dt;
      }

      // Попадания: пуля — враг.
      const bullets = bulletsRef.current;
      const enemies = enemiesRef.current;
      for (let i = bullets.length - 1; i >= 0; i -= 1) {
        const b = bullets[i];
        for (let j = enemies.length - 1; j >= 0; j -= 1) {
          const e = enemies[j];
          const dx = b.x - e.x;
          const dy = b.y - e.y;
          if (dx * dx + dy * dy < (e.r + 6) * (e.r + 6)) {
            bullets.splice(i, 1);
            e.hp -= 1;
            if (e.hp <= 0) {
              enemies.splice(j, 1);
              st.destroyed += 1;
              st.score = st.destroyed * POINTS_PER_KILL;
            }
            break;
          }
        }
      }

      // Враг долетел до базы — минус жизнь.
      for (let j = enemies.length - 1; j >= 0; j -= 1) {
        if (enemies[j].y > H - 40) {
          enemies.splice(j, 1);
          st.lives -= 1;
          st.flashUntil = now + 300;
          hapticImpact('heavy');
        }
      }

      // HUD — обновляем React только когда цифры изменились.
      const tl = Math.max(0, Math.ceil((ROUND_MS - st.elapsedMs) / 1000));
      if (
        hudRef.current.score !== st.score ||
        hudRef.current.timeLeft !== tl ||
        hudRef.current.lives !== st.lives
      ) {
        hudRef.current = { score: st.score, timeLeft: tl, lives: st.lives };
        setScore(st.score);
        setTimeLeft(tl);
        setLives(st.lives);
      }

      draw(now);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pointShip = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = W / rect.width;
    const sy = H / rect.height;
    shipRef.current.tx = Math.max(24, Math.min(W - 24, (e.clientX - rect.left) * sx));
    shipRef.current.ty = Math.max(H - 180, Math.min(H - 40, (e.clientY - rect.top) * sy));
  };

  const playAgain = () => {
    hapticImpact('medium');
    submittedRef.current = false;
    setLastReward(null);
    setScore(0);
    setTimeLeft(45);
    setLives(MAX_LIVES);
    setPhase('playing');
    stateRef.current = {
      running: true,
      startedAt: performance.now(),
      elapsedMs: 0,
      lastFire: 0,
      lastSpawn: 0,
      destroyed: 0,
      score: 0,
      lives: MAX_LIVES,
      flashUntil: 0,
    };
    shipRef.current = { x: W / 2, y: H - 70, tx: W / 2, ty: H - 70 };
    bulletsRef.current = [];
    enemiesRef.current = [];
    hudRef.current = { score: -1, timeLeft: -1, lives: -1 };
  };

  return (
    <div className="screen">
      <h1>🚀 Космический бой</h1>
      <p className="muted">Веди корабль пальцем — он стреляет сам. Сбивай станции и астероиды.</p>

      <div className="game-hud">
        <span>
          Очки: <b>{score}</b>
        </span>
        <span>
          Время: <b>{timeLeft}с</b>
        </span>
        <span>
          Жизни: <b>{'❤️'.repeat(Math.max(0, lives)) || '—'}</b>
        </span>
      </div>

      <div className="shooter-wrap">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="shooter-canvas"
          onPointerDown={pointShip}
          onPointerMove={(e) => {
            if (e.buttons > 0) pointShip(e);
          }}
        />
      </div>

      {phase === 'over' && (
        <div className="game-over">
          <h2>Бой завершён! 🚀</h2>
          <p>
            Очки: <b>{score}</b>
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
