// Сид: 3 тестовых пилота с прогрессом, зданиями и историей матчей,
// чтобы лидерборд и /progress сразу было на чём проверять.
// Запуск: pnpm --filter @space-match3/server db:seed
import { PrismaClient } from '@prisma/client';
import { STARTING_PROGRESS } from '../src/config/constants.js';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const pilots = [
    { telegramId: 111_111_111, username: 'nova_pilot', firstName: 'Nova', totalScore: 42_000, level: 5, xp: 1200, energy: 250, metal: 400, crystal: 80 },
    { telegramId: 222_222_222, username: 'star_commander', firstName: 'Vega', totalScore: 18_500, level: 3, xp: 600, energy: 180, metal: 220, crystal: 45 },
    { telegramId: 333_333_333, username: 'void_runner', firstName: 'Orion', totalScore: 7_200, level: 2, xp: 250, energy: 120, metal: 150, crystal: 30 },
  ];

  for (const p of pilots) {
    const user = await prisma.user.upsert({
      where: { telegramId: BigInt(p.telegramId) },
      update: { username: p.username, firstName: p.firstName },
      create: {
        telegramId: BigInt(p.telegramId),
        username: p.username,
        firstName: p.firstName,
        progress: { create: { ...STARTING_PROGRESS, level: p.level, xp: p.xp, energy: p.energy, metal: p.metal, crystal: p.crystal, totalScore: p.totalScore } },
        buildings: {
          create: [
            { buildingType: 'Reactor', level: 2 },
            { buildingType: 'Mine', level: 2 },
            { buildingType: 'Lab', level: 1 },
            { buildingType: 'Hangar', level: 1 },
          ],
        },
      },
    });
    await prisma.matchResult.create({
      data: { userId: user.id, levelId: 1, score: p.totalScore, moves: 25, durationMs: 120_000, energyEarned: 100, metalEarned: 100, crystalEarned: 10 },
    });
    console.log(`Seeded pilot ${p.firstName} (@${p.username}), totalScore=${p.totalScore}`);
  }
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
