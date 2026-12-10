// Карточка здания базы: иконка, уровень, бонус, цена апгрейда.
// Цена показана для информации (формула из баланса сервера):
// energy = 20 * N, metal = 50 * N, crystal = 10 * (N - 1), N — целевой уровень.
// Итоговую проверку и списание делает сервер.
import { useState } from 'react';
import { useGameStore } from '../store/useGameStore';
import { hapticImpact } from '../telegram/sdk';
import type { Building, Resources } from '../types';

export const MAX_BUILDING_LEVEL = 10;

const META: Record<Building['buildingType'], { icon: string; name: string; desc: string }> = {
  Reactor: { icon: '⚛️', name: 'Реактор', desc: '+5 энергии/час за уровень' },
  Mine: { icon: '⛏️', name: 'Шахта', desc: '+5 металла/час за уровень' },
  Lab: { icon: '🔬', name: 'Лаборатория', desc: '+10% к очкам за уровень' },
  Hangar: { icon: '🛸', name: 'Ангар', desc: '+1 ход за уровень (макс. +5)' },
};

export function upgradeCost(targetLevel: number): Resources {
  return {
    energy: 20 * targetLevel,
    metal: 50 * targetLevel,
    crystal: 10 * Math.max(0, targetLevel - 1),
  };
}

export function BuildingCard({ building }: { building: Building }) {
  const [busy, setBusy] = useState(false);
  const progress = useGameStore((s) => s.progress);
  const upgrade = useGameStore((s) => s.upgrade);
  const meta = META[building.buildingType];
  const isMax = building.level >= MAX_BUILDING_LEVEL;
  const cost = isMax ? null : upgradeCost(building.level + 1);
  const canAfford =
    !!cost && !!progress &&
    progress.energy >= cost.energy && progress.metal >= cost.metal && progress.crystal >= cost.crystal;

  const onUpgrade = async () => {
    if (!canAfford || busy) return;
    hapticImpact('medium');
    setBusy(true);
    try {
      await upgrade(building.id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="building-card">
      <div className="building-icon">{meta.icon}</div>
      <div className="building-info">
        <div className="building-name">{meta.name} <span className="level">ур. {building.level}</span></div>
        <div className="building-desc">{meta.desc}</div>
        {cost && (
          <div className="building-cost">
            ⚡ {cost.energy} · 🔩 {cost.metal} · 💎 {cost.crystal}
          </div>
        )}
      </div>
      <button
        className="btn btn-primary building-btn"
        disabled={isMax || !canAfford || busy}
        onClick={onUpgrade}
      >
        {isMax ? 'МАКС' : busy ? '…' : 'Улучшить'}
      </button>
    </div>
  );
}
