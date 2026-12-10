# Бэкенд Space Match-3: Node 22 + pnpm + Prisma.
# Использование (VPS или Render Docker):
#   docker build -f apps/server/Dockerfile -t space-match3-server .
#   docker run -p 3001:3001 --env-file apps/server/.env space-match3-server
# PORT, DATABASE_URL и BOT_TOKEN задаются через окружение, не в образе.
# Миграции накатываются при старте (prisma migrate deploy).
FROM node:22-slim
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@9.15.9 --activate

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/server/package.json apps/server/package.json
COPY apps/client/package.json apps/client/package.json

RUN pnpm install --ignore-scripts --no-frozen-lockfile

COPY . .

RUN pnpm --filter @space-match3/server db:generate \
  && pnpm --filter @space-match3/server build

WORKDIR /app/apps/server
ENV NODE_ENV=production
EXPOSE 3001
CMD ["sh", "-c", "pnpm db:deploy && node dist/index.js"]
