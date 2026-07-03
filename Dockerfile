# Dockerfile
FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server ./server
COPY public ./public

RUN mkdir -p /app/data
VOLUME ["/app/data"]

ENV NODE_ENV=production
EXPOSE 3000

# Run as a non-root user for defense in depth
RUN useradd --uid 1001 --create-home appuser && chown -R appuser /app
USER appuser

CMD ["node", "server/server.js"]
