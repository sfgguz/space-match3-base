// Платежи — ЗАГЛУШКА: возвращает 501 NOT_IMPLEMENTED, денег не списывает.
// Роуты уже есть, чтобы фронт мог их вызывать; реализация — на later-шаге.
import { Router, type Request, type Response, type NextFunction } from 'express';
import { paymentService } from '../services/paymentService.js';
import { getOrCreateUser } from '../services/authService.js';
import { ApiError } from '../middleware/errorHandler.js';

async function resolveUserId(req: Request): Promise<string> {
  if (!req.telegramUser) throw ApiError.unauthorized('Missing Telegram user');
  if (req.userId) return req.userId;
  const user = await getOrCreateUser(req.telegramUser);
  req.userId = user.id;
  return user.id;
}

const router = Router();

router.post('/stars', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = await resolveUserId(req);
    const { amount, productId } = req.body as { amount?: unknown; productId?: unknown };
    if (typeof amount !== 'number' || typeof productId !== 'string') throw ApiError.badRequest('VALIDATION_ERROR', 'amount and productId are required');
    res.json(paymentService.createStarsInvoice({ userId, provider: 'STARS', amount, productId }));
  } catch (err) { next(err); }
});

router.post('/ton', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = await resolveUserId(req);
    const { amount, productId } = req.body as { amount?: unknown; productId?: unknown };
    if (typeof amount !== 'number' || typeof productId !== 'string') throw ApiError.badRequest('VALIDATION_ERROR', 'amount and productId are required');
    res.json(paymentService.createTonPayment({ userId, provider: 'TON', amount, productId }));
  } catch (err) { next(err); }
});

export default router;
