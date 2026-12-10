// Лидерборд: только глобальный, без сброса (решение от 2026-12-10).
// Ранг = позиция по totalScore (DESC), при равенстве — раньше созданный прогресс.
import { LEADERBOARD } from '../config/constants.js';
import { prisma } from '../prisma/client.js';
import { ApiError } from '../middleware/errorHandler.js';

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  telegramId: number;
  username: string | null;
  firstName: string;
  totalScore: number;
  level: number;
}

export async function getTopLeaderboard(limit: number = LEADERBOARD.defaultLimit): Promise<LeaderboardEntry[]> {
  const safeLimit = Math.min(Math.max(1, limit), LEADERBOARD.maxLimit);
  const rows = await prisma.playerProgress.findMany({
    orderBy: [{ totalScore: 'desc' }, { createdAt: 'asc' }],
    take: safeLimit,
    include: { user: { select: { id: true, telegramId: true, username: true, firstName: true } } },
  });
  return rows.map((row, i) => ({
    rank: i + 1,
    userId: row.user.id,
    telegramId: Number(row.user.telegramId),
    username: row.user.username,
    firstName: row.user.firstName,
    totalScore: row.totalScore,
    level: row.level,
  }));
}

export async function getMyRank(userId: string): Promise<LeaderboardEntry> {
  const me = await prisma.playerProgress.findUnique({
    where: { userId },
    include: { user: { select: { id: true, telegramId: true, username: true, firstName: true } } },
  });
  if (!me) throw ApiError.notFound('Progress not found');
  // Сколько игроков строго впереди меня.
  const ahead = await prisma.playerProgress.count({ where: { totalScore: { gt: me.totalScore } } });
  return {
    rank: ahead + 1,
    userId: me.user.id,
    telegramId: Number(me.user.telegramId),
    username: me.user.username,
    firstName: me.user.firstName,
    totalScore: me.totalScore,
    level: me.level,
  };
}
