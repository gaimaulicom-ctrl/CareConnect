# CareConnect - Docker Configuration
# Multi-stage build for optimized production image

FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production=false
COPY . .
RUN npm run build

FROM node:20-alpine AS production
WORKDIR /app
RUN npm install -g wrangler@4
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package.json ./
EXPOSE 3000
CMD ["wrangler", "pages", "dev", "dist", "--ip", "0.0.0.0", "--port", "3000"]
