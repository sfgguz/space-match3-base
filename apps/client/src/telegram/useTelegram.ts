// React-хук поверх Telegram SDK: состояние WebApp, пользователь, тема.
// Перерендер при смене темы Telegram не отслеживаем — тема применяется
// один раз при старте (см. theme.ts) и при возврате на экран.
import { useMemo } from 'react';
import { getInitData, getTelegramUser, getThemeParams, getWebApp, isTelegram } from './sdk';
import type { TelegramThemeParams, TelegramWebAppUser } from './sdk';

export interface UseTelegramResult {
  /** true, если открыто внутри Telegram. */
  inTelegram: boolean;
  /** Сырой initData (пусто вне Telegram). */
  initData: string;
  /** Пользователь из initDataUnsafe — только для отображения. */
  user: TelegramWebAppUser | null;
  themeParams: TelegramThemeParams;
  colorScheme: 'light' | 'dark';
  isExpanded: boolean;
}

export function useTelegram(): UseTelegramResult {
  return useMemo(() => {
    const app = getWebApp();
    return {
      inTelegram: isTelegram(),
      initData: getInitData(),
      user: getTelegramUser(),
      themeParams: getThemeParams(),
      colorScheme: app?.colorScheme ?? 'dark',
      isExpanded: app?.isExpanded ?? false,
    };
  }, []);
}
