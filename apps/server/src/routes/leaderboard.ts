// Лидерборд: глобальный, без сброса.
import { Router, type Request, type Response, type NextFunction } from 'express';
import { getOrCreateUser } from '../services/authService.js';
import { getMyRank, getTopLeaderboard } from '../services/leaderboardService.js';
import { ApiError } from '../middleware/errorHandler.js';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = Number(req.query.limit ?? 100);
    res.json({ entries: await getTopLeaderboard(Number.isFinite(limit) ? limit : 100) });
  } catch (err) { next(err); }
});

router.get('/me', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.telegramUser) throw ApiError.unauthorized('Missing Telegram user');
    const user = await getOrCreateUser(req.telegramUser);
    res.json(await getMyRank(user.id));
  } catch (err) { next(err); }
});

export default router;
