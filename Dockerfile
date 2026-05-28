# syntax=docker/dockerfile:1.7

FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat
RUN corepack enable
ENV PNPM_HOME=/pnpm
ENV PATH=$PNPM_HOME:$PATH

# Produce a minimal monorepo subgraph containing only @kixu/api and its workspace deps.
FROM base AS pruner
WORKDIR /app
COPY . .
RUN pnpm dlx turbo@^2.3.3 prune @kixu/api --docker

# Install full deps (incl. dev) and build the API + its workspace deps via turbo.
FROM base AS installer
WORKDIR /app
COPY --from=pruner /app/out/json/ ./
RUN pnpm install --frozen-lockfile
COPY --from=pruner /app/out/full/ ./
RUN pnpm turbo run build --filter=@kixu/api

# Slim runtime image: prod-only deps + compiled outputs.
FROM node:22-alpine AS runner
RUN apk add --no-cache libc6-compat
RUN corepack enable
RUN addgroup -S kixu && adduser -S kixu -G kixu
WORKDIR /app
ENV NODE_ENV=production

COPY --from=pruner --chown=kixu:kixu /app/out/json/ ./
RUN pnpm install --frozen-lockfile --prod

COPY --from=installer --chown=kixu:kixu /app/apps/api/dist ./apps/api/dist
COPY --from=installer --chown=kixu:kixu /app/packages/db/dist ./packages/db/dist

USER kixu
EXPOSE 3001
CMD ["node", "apps/api/dist/main.js"]
