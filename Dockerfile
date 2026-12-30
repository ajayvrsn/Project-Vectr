FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts server.ts ./
COPY src ./src
COPY server ./server
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
RUN mkdir /app/data && chown node:node /app/data
COPY --from=build /app/node_modules ./node_modules
# Keep the server bundle and its source map out of the public static directory.
COPY --from=build /app/dist/server.cjs ./server.cjs
COPY --from=build /app/dist/index.html ./dist/
COPY --from=build /app/dist/assets ./dist/assets
COPY scripts/backup.mjs ./scripts/
USER node
EXPOSE 3000
CMD ["node", "server.cjs"]
