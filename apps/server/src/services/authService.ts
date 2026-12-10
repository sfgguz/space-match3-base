// Auth-сервис: находит пользователя по telegramId или создаёт его вместе
// со стартовым прогрессом и 4 базовыми зданиями 1-го уровня.
import { STARTING_PROGRESS } from '../config/constants.js';
import { prisma } from '../prisma/client.js';
import type { TelegramUser } from '../utils/telegramAuth.js';

export async function getOrCreateUser(tg: TelegramUser) {
  const user = await prisma.user.upsert({
    where: { telegramId: BigInt(tg.id) },
    update: {
      username: tg.username ?? null,
      firstName: tg.firstName,
      lastName: tg.lastName ?? null,
      photoUrl: tg.photoUrl ?? null,
    },
    create: {
      telegramId: BigInt(tg.id),
      username: tg.username ?? null,
      firstName: tg.firstName,
      lastName: tg.lastName ?? null,
      photoUrl: tg.photoUrl ?? null,
      progress: { create: { ...STARTING_PROGRESS } },
      buildings: {
        create: [
          { buildingType: 'Reactor', level: 1 },
          { buildingType: 'Mine', level: 1 },
          { buildingType: 'Lab', level: 1 },
          { buildingType: 'Hangar', level: 1 },
        ],
      },
    },
    include: { progress: true, buildings: true },
  });
  return user;
}

export function toPublicUser(user: { id: string; telegramId: bigint; username: string | null; firstName: string; lastName: string | null; photoUrl: string | null }) {
  return {
    id: user.id,
    telegramId: Number(user.telegramId),
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    photoUrl: user.photoUrl,
  };
}
