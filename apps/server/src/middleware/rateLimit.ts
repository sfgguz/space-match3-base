// Простой in-memory rate-limit (для v1 достаточно; в проде заменить на Redis).
// Лимит считается отдельно по IP и по telegramId, чтобы один юзер не забивал API.
import type { NextFunction, Request, Response } from 'express';
import { ApiError } from './errorHandler.js';

interface Bucket { count: number; resetAt: number; }
const buckets = new Map<string, Bucket>();

export function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const key = `${req.ip ?? 'unknown'}:${req.telegramUser?.id ?? 'anon'}`;
    const now = Date.now();
    const bucket = buckets.get(key);
    if (!bucket || now >= bucket.resetAt) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > maxRequests) return next(ApiError.tooManyRequests());
    return next();
  };
}

// Дефолтные лимиты: 120 запросов/мин на обычные роуты, 20/мин на отправку матча.
export const apiRateLimit = rateLimit(120, 60_000);
export const matchRateLimit = rateLimit(20, 60_000);
