// Конфигурация окружения: читается только из process.env, секреты не хардкодим.
import 'dotenv/config';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 3001),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  // CORS_ORIGIN может быть списком через запятую, например:
  // https://space-match3-client.onrender.com,https://space-match3.vercel.app
  // Локально по умолчанию только http://localhost:5173.
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  databaseUrl: process.env.DATABASE_URL ?? 'postgresql://space:space_dev_password@localhost:5432/space_match3?schema=public',
  // Токен нужен только для проверки подписи initData. В dev без токена
  // сервер стартует, но /auth/telegram вернёт 401 (см. telegramAuth.ts).
  botToken: process.env.BOT_TOKEN ?? '',
  botTokenConfigured: Boolean(process.env.BOT_TOKEN && process.env.BOT_TOKEN !== 'PASTE_YOUR_BOT_TOKEN_HERE'),
};

export function requireBotToken(): string {
  return required('BOT_TOKEN');
}
