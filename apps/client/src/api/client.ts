// Единственная точка доступа к API. Все запросы идут отсюда.
// Каждый запрос шлёт initData в заголовке X-Telegram-Init-Data.
// Вне Telegram (dev) — фолбэк X-Dev-Telegram-Id из VITE_DEV_TELEGRAM_ID.
import { getInitData } from '../telegram/sdk';
import { ApiClientError } from '../types';

// Порядок фолбэков:
// 1) VITE_API_URL из env — основной вариант на деплое
//    (Vercel/Render: https://<backend>.onrender.com/api).
// 2) В production без VITE_API_URL — относительный /api
//    (работает, если фронт и бэкенд на одном домене или настроен
//    rewrite /api/* -> бэкенд, см. DEPLOY.md).
// 3) В dev — локальный бэкенд.
const API_URL = (
  import.meta.env.VITE_API_URL ??
  (import.meta.env.PROD ? '/api' : 'http://localhost:3001/api')
).replace(/\/$/, '');
const DEV_TELEGRAM_ID = import.meta.env.VITE_DEV_TELEGRAM_ID ?? '111111111';

export function getApiUrl(): string {
  return API_URL;
}

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const initData = getInitData();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (initData) {
    headers['X-Telegram-Init-Data'] = initData;
  } else if (import.meta.env.DEV) {
    // Dev-режим без Telegram: бэкенд принимает этот заголовок,
    // только когда BOT_TOKEN не задан (см. README сервера).
    headers['X-Dev-Telegram-Id'] = DEV_TELEGRAM_ID;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch {
    throw new ApiClientError(0, 'NETWORK_ERROR', 'Нет связи с сервером. Проверьте, что бэкенд запущен.');
  }

  const body = await parseBody(res);
  if (!res.ok) {
    const err = body as { error?: { code?: string; message?: string } } | null;
    throw new ApiClientError(
      res.status,
      err?.error?.code ?? 'REQUEST_FAILED',
      err?.error?.message ?? `Ошибка сервера: ${res.status}`,
    );
  }
  return body as T;
}

export const apiGet = <T>(path: string): Promise<T> => apiRequest<T>(path, { method: 'GET' });

export const apiPost = <T>(path: string, data?: unknown): Promise<T> =>
  apiRequest<T>(path, { method: 'POST', body: data === undefined ? undefined : JSON.stringify(data) });
