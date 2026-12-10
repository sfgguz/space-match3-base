// Обёртка над Telegram Web App SDK (window.Telegram.WebApp).
// Вне Telegram (обычный браузер, dev-режим) все методы — безопасные no-op,
// а initData пустая: API-клиент тогда использует dev-фолбэк.

export interface TelegramWebAppUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}

export interface TelegramThemeParams {
  bg_color?: string;
  text_color?: string;
  hint_color?: string;
  link_color?: string;
  button_color?: string;
  button_text_color?: string;
  secondary_bg_color?: string;
}

export interface TelegramWebApp {
  initData: string;
  initDataUnsafe: { user?: TelegramWebAppUser; start_param?: string };
  version: string;
  colorScheme: 'light' | 'dark';
  themeParams: TelegramThemeParams;
  isExpanded: boolean;
  viewportHeight: number;
  ready: () => void;
  expand: () => void;
  close: () => void;
  setHeaderColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
  HapticFeedback: {
    impactOccurred: (style: 'light' | 'medium' | 'heavy' | 'rigid' | 'soft') => void;
    notificationOccurred: (type: 'error' | 'success' | 'warning') => void;
    selectionChanged: () => void;
  };
  MainButton: {
    text: string;
    isVisible: boolean;
    show: () => void;
    hide: () => void;
    setText: (text: string) => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  BackButton: {
    isVisible: boolean;
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  openTelegramLink: (url: string) => void;
}

declare global {
  interface Window {
    Telegram?: { WebApp: TelegramWebApp };
  }
}

/** WebApp или null, если страница открыта не в Telegram. */
export function getWebApp(): TelegramWebApp | null {
  return window.Telegram?.WebApp ?? null;
}

export function isTelegram(): boolean {
  return getWebApp() !== null;
}

/** Сырой initData для подписи запросов к API. Вне Telegram — пустая строка. */
export function getInitData(): string {
  return getWebApp()?.initData ?? '';
}

/** Пользователь из initDataUnsafe (недоверенные данные, только для UI). */
export function getTelegramUser(): TelegramWebAppUser | null {
  return getWebApp()?.initDataUnsafe?.user ?? null;
}

export function getThemeParams(): TelegramThemeParams {
  return getWebApp()?.themeParams ?? {};
}

/** Инициализация Mini App: ready + expand на весь экран. */
export function initTelegramApp(): void {
  const app = getWebApp();
  if (!app) return;
  app.ready();
  app.expand();
}

export function hapticImpact(style: 'light' | 'medium' | 'heavy' = 'light'): void {
  try {
    getWebApp()?.HapticFeedback.impactOccurred(style);
  } catch {
    // Haptics недоступны — игнорируем.
  }
}

export function hapticNotification(type: 'error' | 'success' | 'warning'): void {
  try {
    getWebApp()?.HapticFeedback.notificationOccurred(type);
  } catch {
    // Haptics недоступны — игнорируем.
  }
}

/** Показать MainButton с текстом и обработчиком; возвращает функцию скрытия. */
export function showMainButton(text: string, onClick: () => void): () => void {
  const app = getWebApp();
  if (!app) return () => undefined;
  app.MainButton.setText(text);
  app.MainButton.onClick(onClick);
  app.MainButton.show();
  return () => {
    app.MainButton.offClick(onClick);
    app.MainButton.hide();
  };
}

/** Показать BackButton; возвращает функцию скрытия. */
export function showBackButton(onClick: () => void): () => void {
  const app = getWebApp();
  if (!app) return () => undefined;
  app.BackButton.onClick(onClick);
  app.BackButton.show();
  return () => {
    app.BackButton.offClick(onClick);
    app.BackButton.hide();
  };
}

export function closeApp(): void {
  getWebApp()?.close();
}
