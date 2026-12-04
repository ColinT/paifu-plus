# Build from monorepo root (required for npm workspaces):
#   docker build -f services/game-server/Dockerfile .
#
# Suga: monorepo root, build context `.`, Dockerfile path services/game-server/Dockerfile (see SUGA.md).

FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV HUSKY=0
COPY package.json package-lock.json ./
COPY packages ./packages
COPY services ./services
COPY apps ./apps
RUN npm ci
RUN npm run build:game-server
RUN npm prune --omit=dev

FROM node:22-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HUSKY=0
ENV PORT=8080
COPY --from=build /app /app
EXPOSE 8080
CMD ["npm", "run", "start", "-w", "@paifu/game-server"]
