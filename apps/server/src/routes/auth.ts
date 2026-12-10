// POST /api/auth/telegram — вход по Telegram initData.
// Тело: { initData: string } или заголовок X-Telegram-Init-Data.
// Создаёт пользователя при первом входе, возвращает профиль + прогресс.
import { Router, type Request, type Response, type NextFunction } from 'express';
import { getOrCreateUser, toPublicUser } from '../services/authService.js';
import { ApiError } from '../middleware/errorHandler.js';

const router = Router();

router.post('/telegram', async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!req.telegramUser) throw ApiError.unauthorized('Missing Telegram user');
    const user = await getOrCreateUser(req.telegramUser);
    req.userId = user.id;
    res.json({ user: toPublicUser(user), progress: user.progress, buildings: user.buildings });
  } catch (err) { next(err); }
});

export default router;
