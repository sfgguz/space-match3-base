// Auth API: вход по Telegram initData (заголовок ставит api/client.ts).
import { apiPost } from './client';
import type { AuthResponse } from '../types';

export function loginWithTelegram(): Promise<AuthResponse> {
  return apiPost<AuthResponse>('/auth/telegram', {});
}
