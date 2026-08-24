FROM node:22-alpine
WORKDIR /app
RUN apk add --no-cache curl
COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY src ./src
RUN mkdir -p /app/storage/uploads && chown -R node:node /app
USER node
ENV NODE_ENV=production PORT=3000 STORAGE_DIR=/app/storage
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=15s --retries=5 CMD curl -fsS http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "src/server.js"]