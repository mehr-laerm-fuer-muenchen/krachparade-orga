# Setup tool for self-hosting (spec 041): creates tables and first data.
# Not the app itself, that is the Dockerfile in the main folder.
FROM node:24-slim
WORKDIR /app
RUN corepack enable
ENV CI=true

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches ./patches
RUN pnpm install --frozen-lockfile

COPY tsconfig.json ./
COPY src ./src
COPY scripts/db-push-ci.ts ./scripts/
COPY selbst-einrichten/*.ts ./selbst-einrichten/
USER node
CMD ["node_modules/.bin/tsx", "selbst-einrichten/einrichten.ts"]
