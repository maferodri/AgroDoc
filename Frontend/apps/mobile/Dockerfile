FROM node:22-slim AS build
RUN corepack enable
WORKDIR /app
ENV CI=1 EXPO_NO_TELEMETRY=1

COPY . .
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# Genera packages/tokens/build/light.js (sin esto el bundle no resuelve @agrodoc/tokens)
RUN pnpm --filter @agrodoc/tokens build

# Relativa: el navegador habla con un solo origen y nginx hace de proxy
ARG EXPO_PUBLIC_API_URL=/api/v1
ENV EXPO_PUBLIC_API_URL=$EXPO_PUBLIC_API_URL

WORKDIR /app/apps/mobile
RUN pnpm exec expo export --platform web --output-dir dist

FROM nginx:alpine
COPY --from=build /app/apps/mobile/dist /usr/share/nginx/html
COPY apps/mobile/nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
