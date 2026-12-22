# HAREC study journey: a SvelteKit app built into a self-contained Node bundle.
# The build output bundles every dependency, so the runtime image carries only build/ and the SQL migrations.

FROM docker.io/library/node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci --ignore-scripts
COPY . .
# DATABASE_URL is read at startup (not inlined); the build only checks that it is declared
RUN npx svelte-kit sync && DATABASE_URL=postgres://build-placeholder@localhost/none npm run build && \
    ! grep -rq build-placeholder build

FROM docker.io/library/node:24-alpine
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000 \
    MIGRATIONS_DIR=/app/drizzle
COPY --from=build /app/package.json ./
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
USER node
EXPOSE 3000
CMD ["node", "build"]
