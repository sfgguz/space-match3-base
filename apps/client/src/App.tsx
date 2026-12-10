// Корень приложения: инициализация Telegram, первичная загрузка,
// нижняя навигация по трём экранам + магазин и тосты.
import { useEffect } from 'react';
import { BaseScreen } from './screens/BaseScreen';
import { PlayScreen } from './screens/PlayScreen';
import { LeaderboardScreen } from './screens/LeaderboardScreen';
import { ResourceBar } from './components/ResourceBar';
import { ShopModal } from './components/ShopModal';
import { useGameStore } from './store/useGameStore';
import { useUiStore } from './store/useUiStore';
import { initTelegramApp } from './telegram/sdk';
import { applyTelegramTheme } from './telegram/theme';
import { useTelegram } from './telegram/useTelegram';

const NAV: Array<{ id: 'base' | 'play' | 'leaderboard'; label: string; icon: string }> = [
  { id: 'base', label: 'База', icon: '🪐' },
  { id: 'play', label: 'Игра', icon: '🎮' },
  { id: 'leaderboard', label: 'Топ', icon: '🏆' },
];

export function App() {
  const { inTelegram } = useTelegram();
  const screen = useUiStore((s) => s.screen);
  const setScreen = useUiStore((s) => s.setScreen);
  const shopOpen = useUiStore((s) => s.shopOpen);
  const openShop = useUiStore((s) => s.openShop);
  const closeShop = useUiStore((s) => s.closeShop);
  const toasts = useUiStore((s) => s.toasts);
  const dismissToast = useUiStore((s) => s.dismissToast);
  const progress = useGameStore((s) => s.progress);
  const loading = useGameStore((s) => s.loading);
  const error = useGameStore((s) => s.error);
  const bootstrap = useGameStore((s) => s.bootstrap);
  const clearError = useGameStore((s) => s.clearError);

  useEffect(() => {
    initTelegramApp();
    applyTelegramTheme();
    void bootstrap();
    // bootstrap стабилен (определён в сторе один раз).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <span className="app-logo">🛰️ SPACE MATCH-3</span>
        <button className="btn btn-ghost" onClick={openShop}>🛒 Магазин</button>
      </header>

      {!inTelegram && (
        <div className="dev-banner">
          Dev-режим: открыто не в Telegram. Запросы идут с заголовком X-Dev-Telegram-Id.
        </div>
      )}

      <ResourceBar progress={progress} />

      {loading && !progress && <p className="muted center">Загрузка станции…</p>}

      {error && (
        <div className="error-banner">
          <span>{error}</span>
          <button className="btn btn-ghost" onClick={clearError}>✕</button>
        </div>
      )}

      <main className="app-main">
        {screen === 'base' && <BaseScreen />}
        {screen === 'play' && <PlayScreen />}
        {screen === 'leaderboard' && <LeaderboardScreen />}
      </main>

      <nav className="bottom-nav">
        {NAV.map((item) => (
          <button
            key={item.id}
            className={screen === item.id ? 'nav-item active' : 'nav-item'}
            onClick={() => setScreen(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      <ShopModal open={shopOpen} onClose={closeShop} />

      <div className="toasts">
        {toasts.map((t) => (
          <button key={t.id} className="toast" onClick={() => dismissToast(t.id)}>
            {t.message}
          </button>
        ))}
      </div>
    </div>
  );
}
