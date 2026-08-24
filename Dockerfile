FROM node:22-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY src ./src
RUN mkdir -p /app/storage/uploads && chown -R node:node /app
USER node
ENV NODE_ENV=production PORT=3000 STORAGE_DIR=/app/storage
EXPOSE 3000
CMD ["node", "src/server.js"]