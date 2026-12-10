# Space Match-3 + Base Builder — Backend (Шаг 2)

Бэкенд Telegram Mini App: Match-3 + Base Builder, Space/Sci-Fi.
Стек: Node.js + Express + TypeScript, PostgreSQL + Prisma. Монорепозиторий pnpm.
Фронтенда в этом шаге нет, деплоя нет.

## Что сделано

- Авторизация по Telegram `initData` (HMAC-SHA256, `BOT_TOKEN`), без JWT и без пароля.
- Прогресс: `GET /progress`, `POST /progress/save`, `POST /progress/match-result`, `POST /progress/buildings/:id/upgrade`.
- Лидерборд: только глобальный, без сброса — `GET /leaderboard`, `GET /leaderboard/me`.
- Платежи — заглушка: `POST /payments/stars`, `POST /payments/ton` возвращают `501 NOT_IMPLEMENTED`.
- Античит: сервер пересчитывает награды из очков, проверяет очки/ход, ходы, время матча и rate-limit.
- Prisma-схема: `User`, `PlayerProgress`, `Building`, `MatchResult`, `Payment`.

## Запуск (локально)

```bash
cd space-match3-base

# 1. Установить зависимости (pnpm)
pnpm install

# 2. Поднять Postgres
docker compose up -d

# 3. Переменные окружения
cp .env.example .env
cp apps/server/.env.example apps/server/.env
# В .env вставьте реальный BOT_TOKEN (без него /api/* вернёт 401;
# в dev для ручных тестов работает заголовок X-Dev-Telegram-Id)

# 4. Миграции и сид
pnpm --filter @space-match3/server db:generate
pnpm --filter @space-match3/server db:migrate
pnpm --filter @space-match3/server db:seed

# 5. Запуск
pnpm dev:server
# Проверка: GET http://localhost:3001/health
```

## API (кратко)

Все `/api/*` требуют заголовок `X-Telegram-Init-Data` (initData из Telegram Web App).
В dev без бота: заголовок `X-Dev-Telegram-Id: 111111111`.

| Метод | Путь | Что делает |
|---|---|---|
| POST | `/api/auth/telegram` | Вход, создание юзера + стартовый прогресс |
| GET | `/api/progress` | Загрузка прогресса и зданий |
| POST | `/api/progress/save` | Сохранение ресурсов |
| POST | `/api/progress/match-result` | Приём результата матча, начисление наград |
| POST | `/api/progress/buildings/:id/upgrade` | Апгрейд здания (цена на сервере) |
| GET | `/api/leaderboard?limit=100` | Топ-100 глобально |
| GET | `/api/leaderboard/me` | Мой ранг |
| POST | `/api/payments/stars` | Заглушка Stars — 501 |
| POST | `/api/payments/ton` | Заглушка TON — 501 |

## Что дальше (Шаг 3)

React UI + Telegram SDK-обёртка, затем Шаг 4 — Phaser 3 Match-3.
