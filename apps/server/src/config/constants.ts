// Игровой баланс (v1). Меняются только здесь — и на сервере, и в валидации.
// Клиент эти числа не решает: награды за матч пересчитываются на сервере.

export const BUILDING_TYPES = ['Reactor', 'Mine', 'Lab', 'Hangar'] as const;
export type BuildingType = (typeof BUILDING_TYPES)[number];

export const RESOURCE_TYPES = ['energy', 'metal', 'crystal'] as const;
export type ResourceType = (typeof RESOURCE_TYPES)[number];

// Базовая стоимость апгрейда здания до уровня N (N = целевой уровень):
// metal = 50 * N, crystal = 10 * (N - 1), energy = 20 * N.
// Макс. уровень здания — 10.
export const MAX_BUILDING_LEVEL = 10;
export function upgradeCost(targetLevel: number): Record<ResourceType, number> {
  return {
    energy: 20 * targetLevel,
    metal: 50 * targetLevel,
    crystal: 10 * Math.max(0, targetLevel - 1),
  };
}

// Бонус здания за уровень: Reactor +5 энергии/час, Mine +5 металла/час,
// Lab +10% к очкам, Hangar +1 ход за уровень (макс. +5). Точные формулы —
// в progressService при начислении, здесь только коэффициенты.
export const BUILDING_BONUS = {
  Reactor: { energyPerHour: 5 },
  Mine: { metalPerHour: 5 },
  Lab: { scoreMultiplierPerLevel: 0.1 },
  Hangar: { extraMovesPerLevel: 1, maxExtraMoves: 5 },
} as const;

// Валидация результата матча (античит, см. utils/validation.ts).
export const MATCH_LIMITS = {
  minLevelId: 1,
  maxLevelId: 100,
  minMoves: 1,
  maxMoves: 50,
  minDurationMs: 10_000, // быстрее 10 сек — подозрительно
  maxDurationMs: 600_000, // дольше 10 мин — устаревшая сессия
  maxScore: 100_000, // абсолютный потолок за один матч
  maxScorePerMove: 5_000, // очки / ход
  maxResourcePerMatch: 500, // каждого ресурса за матч
  maxXpPerMatch: 1_000,
  initDataMaxAgeSec: 24 * 60 * 60, // initData старше суток не принимаем
} as const;

// Награда за матч считается на сервере: 1 очко = 0.01 ресурса.
// Пример: 10 000 очков -> 100 металла/энергии, кристаллов — в 10 раз меньше.
export const REWARD_RATE = {
  scoreToMetal: 0.01,
  scoreToEnergy: 0.01,
  scoreToCrystal: 0.001,
  scoreToXp: 0.1,
} as const;

// Стартовый прогресс нового игрока.
export const STARTING_PROGRESS = { level: 1, xp: 0, energy: 100, metal: 100, crystal: 20, totalScore: 0 } as const;

// Лидерборд: глобальный, без сброса (решение от 2026-12-10).
export const LEADERBOARD = { defaultLimit: 100, maxLimit: 100 } as const;
