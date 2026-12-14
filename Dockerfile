# syntax=docker/dockerfile:1

# 1. Build del frontend
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. Dependencias de producción del backend + binario nativo de SQLite
FROM node:22-alpine AS deps
WORKDIR /app
RUN apk add --no-cache python3 make g++
COPY package*.json ./
RUN npm ci --omit=dev

# 3. Runtime mínimo
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3040 \
    UPLOAD_DIR=/app/uploads \
    PUBLIC_BASE_URL=https://tarjetas.pruebapublica.com \
    DB_PATH=/app/data/cards.db
RUN apk add --no-cache libstdc++ font-dejavu fontconfig \
    && mkdir -p /app/data /app/uploads \
    && chown -R node:node /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY --from=frontend /app/frontend/dist ./frontend/dist
USER node
EXPOSE 3040
CMD ["node", "src/server.js"]
