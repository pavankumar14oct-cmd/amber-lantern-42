# syntax=docker/dockerfile:1.7
# One Dockerfile, three images:
#   docker build --target api -t kc-api .     (API; the same image runs the worker and migrations)
#   docker build --target web -t kc-web .     (Next.js site)
FROM node:22-bookworm-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH CI=1
# Optional: --secret id=ca,src=<bundle.pem> when building behind a TLS-inspecting proxy.
ENV CA=/run/secrets/ca
RUN --mount=type=secret,id=ca,required=false sh -c '[ -f $CA ] && export NODE_EXTRA_CA_CERTS=$CA; corepack enable && corepack prepare pnpm@10.28.0 --activate'
WORKDIR /repo
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/db/package.json packages/db/
COPY packages/pipeline/package.json packages/pipeline/

FROM base AS build
RUN --mount=type=cache,id=pnpm,target=/pnpm/store --mount=type=secret,id=ca,required=false sh -c '[ -f $CA ] && export NODE_EXTRA_CA_CERTS=$CA; pnpm install --frozen-lockfile'
COPY apps apps
COPY packages packages
RUN pnpm --filter @kc/db build && pnpm --filter @kc/pipeline build && pnpm --filter @kc/api build
# The site is built without secrets; it reads API_INTERNAL_URL at runtime.
RUN pnpm --filter @kc/web build

FROM base AS api-deps
RUN --mount=type=cache,id=pnpm,target=/pnpm/store --mount=type=secret,id=ca,required=false sh -c '[ -f $CA ] && export NODE_EXTRA_CA_CERTS=$CA; pnpm install --frozen-lockfile --prod --filter "@kc/api..."'

FROM node:22-bookworm-slim AS api
ENV NODE_ENV=production PORT=4000 KC_SOURCES=/repo/packages/pipeline/config/sources.json
WORKDIR /repo
COPY --from=api-deps /repo ./
COPY --from=build /repo/packages/db/dist packages/db/dist
COPY --from=build /repo/packages/db/migrations packages/db/migrations
COPY --from=build /repo/packages/pipeline/dist packages/pipeline/dist
COPY --from=build /repo/packages/pipeline/config packages/pipeline/config
COPY --from=build /repo/apps/api/dist apps/api/dist
WORKDIR /repo/apps/api
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||4000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
# Worker: ["node","dist/worker.js"]   Migrations: ["node","../../packages/db/dist/migrate.js"]
CMD ["node", "dist/main.js"]

FROM node:22-bookworm-slim AS web
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=build /repo/apps/web/.next/standalone ./
COPY --from=build /repo/apps/web/.next/static apps/web/.next/static
COPY --from=build /repo/apps/web/public apps/web/public
RUN mkdir -p apps/web/.next/cache && chown -R node:node apps/web/.next
USER node
EXPOSE 3000
CMD ["node", "apps/web/server.js"]
