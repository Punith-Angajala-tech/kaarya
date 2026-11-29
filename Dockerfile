# KARYA local evaluation image.
# The app's database, sign-in and server data live on the managed Lovable Cloud backend,
# so this container runs only the web application and connects to that backend with
# the publishable (browser-safe) keys from an optional .env. Without it the guest demo still runs.
# It runs the Vite server because the production build targets Lovable's edge host, not Node.
FROM oven/bun:1.2-alpine AS deps
WORKDIR /app
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

FROM oven/bun:1.2-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=development
COPY --from=deps --chown=bun:bun /app/node_modules ./node_modules
COPY --chown=bun:bun . .
USER bun
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=40s --retries=5 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
CMD ["bun", "run", "dev", "--host", "0.0.0.0", "--port", "8080"]
