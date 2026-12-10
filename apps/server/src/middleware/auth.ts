// Auth-middleware: проверяет initData из заголовка X-Telegram-Init-Data
// (или из тела { initData }) и кладёт пользователя в req.telegramUser.
// JWT не используется: initData проверяется на каждом запросе.
// Для локальной разработки без бота можно передать заголовок
// X-Dev-Telegram-Id только при NODE_ENV=development — и только для ручных тестов.
import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { TelegramAuthError, validateTelegramInitData } from '../utils/telegramAuth.js';
import { ApiError } from './errorHandler.js';

export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  try {
    const initData = req.header('x-telegram-init-data') ?? (req.body as Record<string, unknown> | undefined)?.initData;
    if (typeof initData === 'string' && initData.length > 0) {
      const validated = validateTelegramInitData(initData, env.botToken);
      req.telegramUser = validated.user;
      return next();
    }
    // Dev-режим без Telegram: только локально, никогда в проде.
    if (env.nodeEnv === 'development') {
      const devId = req.header('x-dev-telegram-id');
      if (devId && /^\d+$/.test(devId)) {
        req.telegramUser = { id: Number(devId), firstName: 'Dev Pilot', username: 'dev_pilot' };
        return next();
      }
    }
    throw new TelegramAuthError('Missing X-Telegram-Init-Data header');
  } catch (err) {
    if (err instanceof TelegramAuthError) return next(ApiError.unauthorized(err.message));
    return next(err);
  }
}
