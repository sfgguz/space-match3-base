// Таблица лидерборда: место, имя, уровень, очки. Своя строка подсвечивается.
import type { LeaderboardEntry } from '../types';

function displayName(e: LeaderboardEntry): string {
  if (e.username) return `@${e.username}`;
  return e.firstName || 'Пилот';
}

export function LeaderboardTable({
  entries,
  myUserId,
  loading,
}: {
  entries: LeaderboardEntry[];
  myUserId: string | null;
  loading: boolean;
}) {
  if (loading) return <p className="muted center">Загрузка рейтинга…</p>;
  if (entries.length === 0) return <p className="muted center">Пока никто не играл. Стань первым!</p>;
  return (
    <ol className="leaderboard">
      {entries.map((e) => (
        <li key={e.userId} className={e.userId === myUserId ? 'me' : ''}>
          <span className="rank">{e.rank <= 3 ? ['🥇', '🥈', '🥉'][e.rank - 1] : `#${e.rank}`}</span>
          <span className="name">{displayName(e)}</span>
          <span className="lvl">ур. {e.level}</span>
          <span className="points">{e.totalScore.toLocaleString('ru-RU')}</span>
        </li>
      ))}
    </ol>
  );
}
