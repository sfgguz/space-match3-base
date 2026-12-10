// Экран «Лидерборд»: глобальный топ-100 + моё место.
import { useCallback, useEffect, useState } from 'react';
import { fetchLeaderboard, fetchMyRank } from '../api/leaderboard';
import { LeaderboardTable } from '../components/LeaderboardTable';
import { useGameStore } from '../store/useGameStore';
import { ApiClientError } from '../types';
import type { LeaderboardEntry } from '../types';

export function LeaderboardScreen() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [me, setMe] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const user = useGameStore((s) => s.user);
  const reloadProgress = useGameStore((s) => s.reloadProgress);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [top, myRank] = await Promise.all([fetchLeaderboard(100), fetchMyRank()]);
      setEntries(top.entries);
      setMe(myRank);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Не удалось загрузить рейтинг');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="screen">
      <h1>🏆 Лидерборд</h1>
      <p className="muted">Глобальный рейтинг пилотов по очкам. Без сброса.</p>
      {me && (
        <div className="my-rank">
          <span>Моё место: <strong>#{me.rank}</strong></span>
          <span>{me.totalScore.toLocaleString('ru-RU')} очков · ур. {me.level}</span>
        </div>
      )}
      {error && (
        <p className="error">
          {error}{' '}
          <button className="btn btn-ghost" onClick={() => { void load(); void reloadProgress(); }}>
            Повторить
          </button>
        </p>
      )}
      <LeaderboardTable entries={entries} myUserId={user?.id ?? null} loading={loading} />
      <button className="btn btn-ghost btn-block" onClick={() => void load()} disabled={loading}>
        Обновить
      </button>
    </div>
  );
}
