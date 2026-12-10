// Прогресс: загрузка, сохранение ресурсов и приём результата матча.
// Все роуты защищены authMiddleware (см. index.ts) — без валидного initData 401.
import { Router, type Request, type Response, type NextFunction } from 'express';
import { getOrCreateUser } from '../services/authService.js';
import { getProgress, saveProgress, submitMatchResult, upgradeBuilding } from '../services/progressService.js';
import { ApiError } from '../middleware/errorHandler.js';
import { validateMatchResult, validateSaveProgress } from '../utils/validation.js';

const router = Router();

// Хелпер: по telegramUser получить/создать юзера и его id в БД.
async function resolveUserId(req: Request): Promise<string> {
  if (!req.telegramUser) throw ApiError.unauthorized('Missing Telegram user');
  if (req.userId) return req.userId;
  const user = await getOrCreateUser(req.telegramUser);
  req.userId = user.id;
  return user.id;
}

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = await resolveUserId(req);
    res.json(await getProgress(userId));
  } catch (err) { next(err); }
});

router.post('/save', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const checked = validateSaveProgress(req.body);
    if (!checked.ok) throw ApiError.badRequest('VALIDATION_ERROR', checked.errors.join('; '));
    const userId = await resolveUserId(req);
    res.json(await saveProgress(userId, checked.value));
  } catch (err) { next(err); }
});

router.post('/match-result', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const checked = validateMatchResult(req.body);
    if (!checked.ok) throw ApiError.badRequest('VALIDATION_ERROR', checked.errors.join('; '));
    const userId = await resolveUserId(req);
    const result = await submitMatchResult(userId, checked.value);
    res.json({ reward: result.reward, progress: result.progress, matchId: result.log.id });
  } catch (err) { next(err); }
});

// POST /api/progress/buildings/:id/upgrade — апгрейд здания (стоимость на сервере).
router.post('/buildings/:id/upgrade', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = await resolveUserId(req);
    res.json(await upgradeBuilding(userId, req.params.id));
  } catch (err) { next(err); }
});

export default router;
