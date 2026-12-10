// Telegram theme params -> CSS-переменные.
// Переменные --tg-* задаёт сам Telegram, --app-* — наши, с космическими
// значениями по умолчанию (тёмная тема), если Telegram их не дал.
import { getThemeParams } from './sdk';

const FALLBACKS: Record<string, string> = {
  '--tg-bg': '#0b1026',
  '--tg-text': '#e8ecff',
  '--tg-hint': '#8b93b8',
  '--tg-link': '#6ea8ff',
  '--tg-button': '#2f6bff',
  '--tg-button-text': '#ffffff',
  '--tg-secondary-bg': '#141a38',
};

export function applyTelegramTheme(): void {
  const root = document.documentElement;
  const params = getThemeParams();
  const map: Record<string, string | undefined> = {
    '--tg-bg': params.bg_color,
    '--tg-text': params.text_color,
    '--tg-hint': params.hint_color,
    '--tg-link': params.link_color,
    '--tg-button': params.button_color,
    '--tg-button-text': params.button_text_color,
    '--tg-secondary-bg': params.secondary_bg_color,
  };
  for (const [key, value] of Object.entries(map)) {
    root.style.setProperty(key, value ?? FALLBACKS[key]);
  }
  // Наши акценты: не зависят от темы Telegram, всегда космические.
  root.style.setProperty('--app-accent', '#7c5cff');
  root.style.setProperty('--app-accent-2', '#22d3ee');
  root.style.setProperty('--app-gold', '#f5c542');
  root.style.setProperty('--app-danger', '#ff5c7a');
  root.style.setProperty('--app-card', 'rgba(255, 255, 255, 0.06)');
  root.style.setProperty('--app-border', 'rgba(255, 255, 255, 0.12)');
}
