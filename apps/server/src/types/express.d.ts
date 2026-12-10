// Расширение типа Request: после auth-middleware здесь лежит юзер из Telegram.
import type { TelegramUser } from '../utils/telegramAuth.js';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      telegramUser?: TelegramUser;
      userId?: string; // id пользователя в нашей БД (после getOrCreateUser)
    }
  }
}
export {};
