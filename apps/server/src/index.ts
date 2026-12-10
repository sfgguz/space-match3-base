// Точка входа: Express + JSON + CORS + rate-limit + роуты + error-handler.
// Запуск: pnpm dev (tsx watch) или pnpm build && pnpm start.
import 'dotenv/config';
import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { env } from './config/env.js';
import { authMiddleware } from './middleware/auth.js';
import { ApiError, isApiError } from './middleware/errorHandler.js';
import { apiRateLimit, matchRateLimit } from './middleware/rateLimit.js';
import authRoutes from './routes/auth.js';
import progressRoutes from './routes/progress.js';
import leaderboardRoutes from './routes/leaderboard.js';
import paymentsRoutes from './routes/payments.js';

export const app = express();
// Render / любой reverse-proxy: корректные req.ip и X-Forwarded-Proto
// нужны для rate-limit и логов. Без этого все клиенты видны как один IP.
app.set('trust proxy', 1);
app.use(cors({ origin: env.corsOrigins }));
app.use(express.json());
app.use(apiRateLimit);

app.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'space-match3-server', botTokenConfigured: env.botTokenConfigured });
});

// Auth-роут сам проверяет initData через middleware внутри роутера? Нет:
// вешаем authMiddleware на все /api/*, кроме /health (он выше).
app.use('/api/auth', authMiddleware, authRoutes);
app.use('/api/progress', authMiddleware, matchRateLimit, progressRoutes);
app.use('/api/leaderboard', authMiddleware, leaderboardRoutes);
app.use('/api/payments', authMiddleware, paymentsRoutes);

// 404 для неизвестных путей.
app.use((_req: Request, _res: Response, next: NextFunction) => next(ApiError.notFound('Route not found')));

// Централизованный обработчик ошибок.
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (isApiError(err)) {
    res.status(err.status).json({ error: { code: err.code, message: err.message } });
    return;
  }
  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } });
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(env.port, () => {
    console.log(`Space Match-3 server listening on http://localhost:${env.port}`);
    if (!env.botTokenConfigured) console.warn('BOT_TOKEN is not configured — /api/* will return 401 (dev header X-Dev-Telegram-Id works in development).');
  });
}
