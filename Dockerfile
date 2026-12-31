# The production image. Built without a database: every page is rendered when visited.
FROM node:24-bookworm-slim
COPY --from=oven/bun:1.3.14 /usr/local/bin/bun /usr/local/bin/bun
# Text drawn onto pictures (the page numbers the home reader sees) needs a font in the image.
RUN apt-get update && apt-get install -y --no-install-recommends fontconfig fonts-dejavu-core \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# All dependencies, not --production: migrations and the admin scripts run from this image.
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .

# Baked into the build: a different address needs a new image.
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NEXT_TELEMETRY_DISABLED=1

# The address points nowhere on purpose: a page that reads data during the build fails it.
RUN DATABASE_URL=postgres://build:build@127.0.0.1:1/build bun run build \
  && mkdir -p uploads private-files .next/cache .cache \
  && chown -R node:node uploads private-files .next .cache

ENV NODE_ENV=production
USER node
EXPOSE 3000
CMD ["node_modules/.bin/next", "start", "-H", "0.0.0.0", "-p", "3000"]
