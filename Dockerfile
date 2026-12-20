# Image of the app for Coolify (spec 040), built in .github/workflows/image.yml.
# The image is public: no secrets in here. The build only gets placeholders,
# the real values are set in Coolify when the container starts.
#
#   docker build --build-arg NODE_VERSION="$(cat .node-version)" -t krachparade-orga .

ARG NODE_VERSION
FROM node:${NODE_VERSION}-slim AS build
WORKDIR /app
RUN corepack enable
ENV NEXT_TELEMETRY_DISABLED=1 CI=true

# Own layer: only runs again when the packages change.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
RUN pnpm install --frozen-lockfile

COPY . .
# Commit of this build; shown as data-dpl-id in the HTML, so the workflow can
# tell which version is live.
ARG GIT_SHA=""
# Placeholders as in pruefungen.yml: the build does not connect to a database.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build \
    AUTH_SECRET=build-platzhalter \
    BUILD_STANDALONE=1 \
    NEXT_DEPLOYMENT_ID="$GIT_SHA" \
    pnpm build

FROM node:${NODE_VERSION}-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# /login does not query the database, so the check never keeps Neon awake.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --start-interval=2s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/login').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
