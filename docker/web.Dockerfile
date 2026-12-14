# syntax=docker/dockerfile:1
FROM node:22-alpine AS construction
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Même adresse pour l'interface et l'API : nginx transmet /api à Laravel.
RUN VITE_API_URL=/api npm run build

FROM nginx:1.28-alpine
COPY --from=docker nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=construction /app/dist /usr/share/nginx/html
