# ---------- build stage ----------
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund
COPY . .
RUN npm run build

# ---------- runtime stage (zero runtime deps — server is bundled) ----------
FROM node:22-slim
ENV NODE_ENV=production
ENV PORT=7860
WORKDIR /app
COPY --from=build /app/dist ./dist
EXPOSE 7860
CMD ["node", "dist/server/index.js"]
