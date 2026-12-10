// Проверка подписи Telegram initData (HMAC-SHA256, по документации Telegram).
// Алгоритм: data_check_string = пары "ключ=значение" (кроме hash), отсортированные
// по ключу и соединённые \n; secret = HMAC_SHA256(key="WebAppData", msg=BOT_TOKEN);
// hash = HMAC_SHA256(secret, data_check_string). Сравниваем в constant-time.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { MATCH_LIMITS } from '../config/constants.js';

export interface TelegramUser {
  id: number;
  username?: string;
  firstName: string;
  lastName?: string;
  photoUrl?: string;
}

export interface ValidatedInitData {
  user: TelegramUser;
  authDate: number;
  raw: string;
}

export class TelegramAuthError extends Error {
  status = 401;
  constructor(message = 'Invalid Telegram initData') {
    super(message);
    this.name = 'TelegramAuthError';
  }
}

export function validateTelegramInitData(initData: string, botToken: string): ValidatedInitData {
  if (!initData) throw new TelegramAuthError('Missing initData');
  if (!botToken) throw new TelegramAuthError('BOT_TOKEN is not configured on the server');

  const params = new URLSearchParams(initData);
  const receivedHash = params.get('hash');
  if (!receivedHash) throw new TelegramAuthError('Missing hash in initData');

  const pairs: string[] = [];
  params.forEach((value, key) => {
    if (key !== 'hash') pairs.push(`${key}=${value}`);
  });
  pairs.sort();
  const dataCheckString = pairs.join('\n');

  const secretKey = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computedHash = createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  const a = Buffer.from(computedHash, 'utf8');
  const b = Buffer.from(receivedHash, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new TelegramAuthError('Invalid initData signature');
  }

  const authDate = Number(params.get('auth_date') ?? 0);
  if (!authDate || Date.now() / 1000 - authDate > MATCH_LIMITS.initDataMaxAgeSec) {
    throw new TelegramAuthError('initData is expired');
  }

  let user: TelegramUser;
  try {
    const rawUser = JSON.parse(params.get('user') ?? '{}') as Record<string, unknown>;
    if (typeof rawUser.id !== 'number') throw new Error('no id');
    user = {
      id: rawUser.id,
      username: typeof rawUser.username === 'string' ? rawUser.username : undefined,
      firstName: typeof rawUser.first_name === 'string' ? rawUser.first_name : 'Pilot',
      lastName: typeof rawUser.last_name === 'string' ? rawUser.last_name : undefined,
      photoUrl: typeof rawUser.photo_url === 'string' ? rawUser.photo_url : undefined,
    };
  } catch {
    throw new TelegramAuthError('Invalid user in initData');
  }

  return { user, authDate, raw: initData };
}
