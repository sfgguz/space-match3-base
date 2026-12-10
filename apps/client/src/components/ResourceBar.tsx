// Полоса ресурсов: энергия, металл, кристаллы + уровень и опыт.
import type { PlayerProgress } from '../types';

const ICONS: Record<string, string> = { energy: '⚡', metal: '🔩', crystal: '💎' };

export function ResourceBar({ progress }: { progress: PlayerProgress | null }) {
  if (!progress) {
    return <div className="resource-bar"><span className="muted">Загрузка ресурсов…</span></div>;
  }
  // Опыт до следующего уровня: 100 XP за уровень (v1, как в стартовом балансе).
  const xpForLevel = 100;
  const xpPct = Math.min(100, Math.round((progress.xp % xpForLevel) / xpForLevel * 100));
  return (
    <div className="resource-bar">
      <div className="level-badge">🚀 Ур. {progress.level}</div>
      <div className="resources">
        <span title="Энергия">{ICONS.energy} {progress.energy}</span>
        <span title="Металл">{ICONS.metal} {progress.metal}</span>
        <span title="Кристаллы">{ICONS.crystal} {progress.crystal}</span>
      </div>
      <div className="xp-bar" title={`Опыт: ${progress.xp} XP`}>
        <div className="xp-fill" style={{ width: `${xpPct}%` }} />
      </div>
      <div className="score-line">🏆 {progress.totalScore.toLocaleString('ru-RU')} очков</div>
    </div>
  );
}
