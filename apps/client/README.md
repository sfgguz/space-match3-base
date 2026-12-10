# Space Match-3 + Base Builder — Frontend (Шаги 3–4)

Фронтенд Telegram Mini App: React + Vite + TypeScript, Telegram Web App SDK,
Phaser 3 для Match-3. Деплоя в этом шаге нет.

## Что сделано

- Экраны: **База** (здания Reactor / Mine / Lab / Hangar, апгрейд через API),
  **Игра** (поле Match-3 на Phaser 3 в `#phaser-game`),
  **Лидерборд** (топ-100 + моё место).
- Игра Match-3 (`src/game/`): поле 8x8, 6 типов тайлов (кристалл, металл,
  энергия, звезда, плазма, лёд) — рисуются через Phaser Graphics/текст,
  без внешних картинок. Чистая логика поля — в `systems/Board.ts`,
  `systems/Matcher.ts`, `systems/Rewards.ts` (без Phaser).
- Telegram SDK-обёртка: `initData`, `ready`/`expand`, theme params → CSS-переменные,
  haptics, MainButton / BackButton, `close()`.
- API-слой: все запросы только через `src/api/client.ts`, на каждый запрос —
  заголовок `X-Telegram-Init-Data`; в dev без Telegram — `X-Dev-Telegram-Id`.
- Сторы Zustand: `useGameStore` (юзер, прогресс, здания, матч, апгрейд),
  `useUiStore` (экран, магазин, тосты).
- Магазин — заглушка: кнопки показывают «скоро», оплату не вызывают.
- Тёмная космическая тема, адаптив под Telegram (max-width 480px, safe-area).

## Запуск (локально)

```bash
cd space-match3-base

# 1. Установить зависимости (pnpm, из корня монорепозитория)
pnpm install

# 2. Бэкенд должен быть запущен (Шаг 2): http://localhost:3001
pnpm dev:server

# 3. Переменные окружения фронтенда
cp apps/client/.env.example apps/client/.env
# VITE_API_URL=http://localhost:3001/api — по умолчанию уже верный

# 4. Запуск фронтенда
pnpm dev:client
# Открыть: http://localhost:5173
# В браузере (не в Telegram) работает dev-режим: запросы идут
# с заголовком X-Dev-Telegram-Id: 111111111.
# В Telegram: откройте Mini App через бота — initData подставится сам.
```

## Как играть (Шаг 4)

- Поле 8x8, ход — свайп или тап по соседней клетке (обмен тайлами).
- Совпадение 3+ убирается, сверху падают новые, каскад засчитывается.
- Очки: 3 в ряд = 100, 4 = 250, 5+ = 500, каждый следующий каскад x1.5.
- Матч: **25 ходов**, цель — максимум очков. Ход без совпадения откатывается
  и не тратится. Если ходов не осталось — поле перетасовывается.
- По окончании Phaser шлёт в React `{ score, moves, durationMs }`, React
  вызывает `submitMatch` — награду считает сервер. Кнопка «Играть снова»
  начинает новый матч. Маленькая тестовая кнопка внизу — только для отладки.

Лимиты (под античит сервера, `apps/server/src/utils/validation.ts`):
очки за ход не больше 3 500 (сервер — 5 000), итог за матч меньше 100 000,
длительность не короче 10 сек (если матч прошёл быстрее — отправка ждёт
остаток времени) и не дольше 10 мин.

## Проверка

```bash
pnpm --filter @space-match3/client typecheck   # tsc --noEmit — 0 ошибок
pnpm --filter @space-match3/client build       # tsc + vite build — успешно
# Смоук-тест чистой логики поля (50 полей + 200 матчей по 25 ходов):
# esbuild из node_modules, /tmp/match3-test.ts — все проверки прошли.
```

## Известные нюансы этой машины (не ошибки кода)

- `pnpm install` / `pnpm add` в этой VM падают на записи `pnpm-lock.yaml`
  (`EPERM chown` на файловой системе workspace). Phaser 3.90.0 добавлен
  в `package.json` и установлен в `node_modules`, но в lockfile его нет —
  на машине с нормальным доступом к файлам `pnpm install` допишет его сам.
  Обход здесь: `pnpm install --ignore-scripts --no-frozen-lockfile`.
- Живой тест «матч → сервер → награда» не проведён: бэкенд + Postgres
  в этой VM не запущены (нет Docker, Prisma-движок не скачан — наследие
  Шага 2). При первом запуске с живым бэкендом прогнать: матч до конца →
  награда → «Играть снова».

## Что дальше

Деплой на бесплатный хостинг (фронт + бэкенд + привязка бота в Telegram).
