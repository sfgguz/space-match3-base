# Деплой — бесплатно, на Render (+ Vercel для фронта)

Проект: Telegram Mini App, Match-3 + Base Builder.
Основной вариант: **Render free** — бэкенд (Web Service) + фронт (Static Site) + Postgres (free).
Альтернатива для фронта: **Vercel Hobby (free)** — см. раздел 5.

Реального деплоя в этом репозитории не делалось, аккаунты не создавались.
Всё ниже — готовый план, файлы `render.yaml` и `apps/server/Dockerfile` уже лежат в проекте.

## Что понадобится от вас

- Репозиторий на GitHub с этим проектом (код уже в `~/workspace/tg-bot-igry/space-match3-base`).
- Аккаунт на [render.com](https://render.com) (бесплатный, регистрация через GitHub).
- Токен бота из BotFather (`/newbot`, затем `/token`). В репозитории его нет, только плейсхолдер `BOT_TOKEN`.
- Аккаунт на [vercel.com](https://vercel.com) — только если фронт будет на Vercel, а не на Render.

## 1. Загрузите код на GitHub

```bash
cd space-match3-base
git init
git add .
git commit -m "Space Match-3: backend + client + deploy configs"
git branch -M main
git remote add origin https://github.com/<ваш-логин>/space-match3-base.git
git push -u origin main
```

Не коммитьте `.env` и токен бота. В репозитории должны быть только `.env.example` с плейсхолдерами.

## 2. Деплой на Render по Blueprint

1. Render Dashboard → **New → Blueprint** → подключите GitHub-репозиторий.
2. Render прочитает `render.yaml` из корня и создаст три ресурса:
   - `space-match3-server` — Web Service, план free, Node.
   - `space-match3-client` — Static Site, план free.
   - `space-match3-db` — PostgreSQL, план free.
3. Нажмите **Apply**. Первый деплой занимает несколько минут.

Важно про имена: URL в Render строятся из имени сервиса — `https://<имя>.onrender.com`.
В `render.yaml` уже заложены имена `space-match3-server` и `space-match3-client`,
поэтому заглушки совпадают с реальными URL:
- бэкенд: `https://space-match3-server.onrender.com`
- фронт: `https://space-match3-client.onrender.com`

Если переименуете сервисы, поправьте `VITE_API_URL` у фронта и `CORS_ORIGIN` у бэкенда.

### Что делает сборка бэкенда

```text
corepack enable && corepack prepare pnpm@9.15.9 --activate
pnpm install --ignore-scripts --no-frozen-lockfile
pnpm --filter @space-match3/server db:generate
pnpm --filter @space-match3/server build
```

При старте выполняется `pnpm db:deploy` (миграции Prisma на Render Postgres),
затем `node dist/index.js`. Порт задаёт сам Render через `PORT`, в коде он уже читается из env.

`pnpm install --ignore-scripts` — обход известного ограничения: postinstall Prisma
падает, если не может скачать движок с `binaries.prisma.sh`. На Render скачивание
обычно работает, флаг нужен как страховка. `--no-frozen-lockfile` нужен,
потому что `pnpm-lock.yaml` в проекте не обновлён после добавления Phaser.

## 3. Заполните переменные окружения

### Бэкенд — `space-match3-server` → Environment

| Переменная | Значение |
|---|---|
| `NODE_ENV` | `production` (уже в `render.yaml`) |
| `DATABASE_URL` | подставляется из `space-match3-db` автоматически |
| `BOT_TOKEN` | **реальный токен из BotFather**. В `render.yaml` стоит `sync: false` — Render попросит ввести его вручную при первом деплое. Без него `/api/*` вернут 401 |
| `CORS_ORIGIN` | `https://space-match3-client.onrender.com` (уже в `render.yaml`; если фронт на Vercel — URL Vercel, можно несколько через запятую) |

После изменения `BOT_TOKEN` или `CORS_ORIGIN` сделайте **Manual Deploy → Deploy latest commit** для бэкенда.

### Фронт — `space-match3-client` → Environment

| Переменная | Значение |
|---|---|
| `VITE_API_URL` | `https://space-match3-server.onrender.com/api` (уже в `render.yaml`) |

`VITE_API_URL` вшивается в сборку Vite на этапе build. Если поменяли URL бэкенда,
передеплойте фронт вручную. Если `VITE_API_URL` не задан, в production фронт
ходит на относительный `/api` — это запасной вариант, а не основной.

## 4. Проверка

```bash
# Бэкенд жив:
curl https://space-match3-server.onrender.com/health
# Ожидается: {"ok":true,"service":"space-match3-server","botTokenConfigured":true}

# Фронт открывается:
curl -I https://space-match3-client.onrender.com/
# Ожидается: HTTP 200
```

Первый запрос к бэкенду на free-плане может идти 30–60 секунд — сервис «просыпается».
Это нормально для Render free, см. раздел «Лимиты».

### Сид (необязательно)

Тестовые данные в базу не заливаются автоматически. Если нужны, один раз в Render Shell бэкенда:

```bash
pnpm --filter @space-match3/server db:seed
```

## 5. Альтернатива: фронт на Vercel, бэкенд на Render

1. Vercel → **Add New → Project** → импортируйте тот же GitHub-репозиторий.
2. Настройки проекта:
   - Framework Preset: **Vite**
   - Root Directory: `apps/client`
   - Build Command: `corepack enable && corepack prepare pnpm@9.15.9 --activate && pnpm install --ignore-scripts --no-frozen-lockfile && pnpm build`
   - Output Directory: `dist`
   - Install Command: оставьте пустым или тем же `pnpm install --ignore-scripts --no-frozen-lockfile`, чтобы Vercel не запускал свой `pnpm install` с postinstall Prisma.
3. Environment Variables: `VITE_API_URL=https://space-match3-server.onrender.com/api`
4. Deploy. Получите URL вида `https://space-match3-xxx.vercel.app`.
5. Вернитесь в Render → `space-match3-server` → Environment → `CORS_ORIGIN=https://space-match3-xxx.vercel.app` → Manual Deploy бэкенда.
6. Дальше используйте URL Vercel как адрес Mini App.

Плюс Vercel: фронт не «засыпает», открывается быстро.
Минус: два дашборда вместо одного, `CORS_ORIGIN` надо держать в актуальном состоянии.

## 6. Привязка Mini App к боту

Только после того, как фронт открывается по HTTPS и `/health` бэкенда отвечает.

### Способ А — через готовый скрипт (рекомендуется)

Токен бота уже сохранён в защищённом хранилище Muse (коннектор `custom.telegram`).
Скрипт: `~/workspace/custom-connectors/custom.telegram/bin/telegram_bot.py`

```bash
python3 ~/workspace/custom-connectors/custom.telegram/bin/telegram_bot.py getMe
# Проверьте, что вернулись id и username вашего бота.

python3 ~/workspace/custom-connectors/custom.telegram/bin/telegram_bot.py setMenuButton https://space-match3-client.onrender.com/
# Для фронта на Vercel — подставьте URL Vercel вместо Render.
```

`setMenuButton` ставит кнопку меню бота «Играть», которая открывает Mini App.

### Способ Б — вручную в BotFather

1. Telegram → `@BotFather` → `/mybots` → выберите бота → **Bot Settings → Menu Button**.
2. **Configure Menu Button** → вставьте URL фронта и текст кнопки, например `Играть`.
3. Откройте бота в Telegram, нажмите кнопку меню — должна открыться игра.

### Проверка в Telegram

- Откройте бота, нажмите «Играть».
- Сыграйте один матч до конца (25 ходов) — награда должна прийти с сервера.
- Зайдите в «Лидерборд» — ваш результат должен появиться в топе.
- Если игра не открывается: проверьте URL фронта в браузере, `/health` бэкенда и `CORS_ORIGIN` (см. ниже).

## 7. Если что-то не работает

| Симптом | Что проверить |
|---|---|
| Фронт открывается, но «Нет связи с сервером» | `VITE_API_URL` на фронте, `/health` бэкенда, бэкенд проснулся после сна (подождите 30–60 сек и обновите) |
| `401` на `/api/*` | `BOT_TOKEN` в Render заполнен и бэкенд передеплоен после этого; в Telegram открывается именно этот бот |
| CORS-ошибка в консоли браузера | `CORS_ORIGIN` на бэкенде равен точному URL фронта, без слэша в конце; после правки — Manual Deploy бэкенда |
| `500` / ошибки Prisma | Логи Render → `space-match3-server` → Logs; проверьте, что миграции накатились (`db:deploy` в startCommand) и `DATABASE_URL` из `space-match3-db` |
| Сборка падает на `prisma generate` | В логах Render — ошибка скачивания движка. Перезапустите деплой, обычно это временный сбой сети |
| Сборка падает на `pnpm install` | Убедитесь, что buildCommand содержит `--ignore-scripts --no-frozen-lockfile`, как в `render.yaml` |

## 8. Лимиты бесплатного тарифа — честно

**Render free, Web Service:**
- Сервис «засыпает» после 15 минут без запросов. Первый запрос после сна — 30–60 секунд.
- 750 часов работы в месяц на аккаунт — одного сервиса хватает, но два free-сервиса уже на грани.
- Нет постоянных логов, нет приоритетной поддержки.

**Render free, PostgreSQL:**
- База бесплатна, но **истекает через 90 дней** (по условиям Render на момент написания — проверяйте срок в дашборде). После истечения данные удаляются.
- Нет автоматических бэкапов и point-in-time восстановления. Для боевой игры базу надо перевести на платный план или делать регулярный экспорт.
- Лимит подключений и объёма — маленький, для теста и первых игроков хватает.

**Render free, Static Site:**
- Статика не «засыпает», лимиты мягче, для фронта этого достаточно.

**Vercel Hobby (если фронт там):**
- Фронт бесплатный, быстрый, без сна. Ограничения по трафику и сборкам — для этой игры с запасом.

Вывод: бесплатного Render хватает, чтобы запустить, показать игру и играть.
Для постоянной работы без сна и без риска потерять базу через 90 дней
понадобится платный план Render (от ~$7/мес за Web Service + ~$6/мес за Postgres на момент написания).

## 9. Dockerfile — для VPS или Render Docker

Файл: `apps/server/Dockerfile`, рядом `.dockerignore` в корне и в `apps/server/`.

```bash
docker build -f apps/server/Dockerfile -t space-match3-server .
docker run -p 3001:3001 --env-file apps/server/.env space-match3-server
```

Переменные `PORT`, `DATABASE_URL`, `BOT_TOKEN` задаются через окружение, в образ не вшиваются.
Миграции накатываются при старте контейнера (`prisma migrate deploy`).
Фронт при этом деплоится отдельно — на Vercel или Render Static, с `VITE_API_URL` на этот сервер.
