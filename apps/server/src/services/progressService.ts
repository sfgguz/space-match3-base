// Сервис прогресса: загрузка, сохранение и начисление наград за матч.
// Награды пересчитываются на сервере из очков, клиентские цифры игнорируются.
import { MAX_BUILDING_LEVEL, REWARD_RATE, upgradeCost } from '../config/constants.js';
import { prisma } from '../prisma/client.js';
import type { MatchResultInput } from '../utils/validation.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function getProgress(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { progress: true, buildings: { orderBy: { buildingType: 'asc' } } },
  });
  if (!user?.progress) throw ApiError.notFound('Progress not found');
  return { userId: user.id, progress: user.progress, buildings: user.buildings };
}

export async function saveProgress(userId: string, resources: { energy: number; metal: number; crystal: number }) {
  const progress = await prisma.playerProgress.update({
    where: { userId },
    data: { ...resources },
  });
  return progress;
}

export interface MatchReward { energy: number; metal: number; crystal: number; xp: number; }

export function computeReward(score: number): MatchReward {
  return {
    energy: Math.floor(score * REWARD_RATE.scoreToEnergy),
    metal: Math.floor(score * REWARD_RATE.scoreToMetal),
    crystal: Math.floor(score * REWARD_RATE.scoreToCrystal),
    xp: Math.floor(score * REWARD_RATE.scoreToXp),
  };
}

// Принять результат матча: записать лог, начислить ресурсы и опыт, обновить totalScore.
// Всё в одной транзакции, чтобы лог и прогресс не расходились.
export async function submitMatchResult(userId: string, input: MatchResultInput) {
  const reward = computeReward(input.score);
  const result = await prisma.$transaction(async (tx) => {
    const log = await tx.matchResult.create({
      data: { userId, levelId: input.levelId, score: input.score, moves: input.moves, durationMs: input.durationMs, energyEarned: reward.energy, metalEarned: reward.metal, crystalEarned: reward.crystal },
    });
    const progress = await tx.playerProgress.update({
      where: { userId },
      data: {
        totalScore: { increment: input.score },
        xp: { increment: reward.xp },
        energy: { increment: reward.energy },
        metal: { increment: reward.metal },
        crystal: { increment: reward.crystal },
        lastPlayedAt: new Date(),
      },
    });
    return { log, progress, reward };
  });
  return result;
}

// Апгрейд здания: стоимость считается на сервере, ресурсы списываются здесь же.
// Если ресурсов не хватает или уровень максимальный — 400.
export async function upgradeBuilding(userId: string, buildingId: string) {
  const building = await prisma.building.findFirst({ where: { id: buildingId, userId } });
  if (!building) throw ApiError.notFound('Building not found');
  if (building.level >= MAX_BUILDING_LEVEL) throw ApiError.badRequest('MAX_LEVEL', 'Building is already at max level');
  const targetLevel = building.level + 1;
  const cost = upgradeCost(targetLevel);
  const progress = await prisma.playerProgress.findUnique({ where: { userId } });
  if (!progress) throw ApiError.notFound('Progress not found');
  if (progress.energy < cost.energy || progress.metal < cost.metal || progress.crystal < cost.crystal) {
    throw ApiError.badRequest('NOT_ENOUGH_RESOURCES', 'Not enough resources to upgrade');
  }
  const updated = await prisma.$transaction(async (tx) => {
    await tx.playerProgress.update({
      where: { userId },
      data: { energy: { decrement: cost.energy }, metal: { decrement: cost.metal }, crystal: { decrement: cost.crystal } },
    });
    return tx.building.update({ where: { id: buildingId }, data: { level: targetLevel } });
  });
  return { building: updated, cost };
}
