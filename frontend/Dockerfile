# Build multi-étapes standard Next.js : l'étape finale ne contient que la
# sortie "standalone" (voir next.config.js) — pas de node_modules complet,
# pas de code source, image de quelques dizaines de Mo au lieu de ~1 Go.

FROM node:20-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

FROM node:20-slim AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# API_URL doit pointer vers le service "backend" du réseau Docker au build
# (Server Components exécutés à la génération des pages statiques) — voir
# docker-compose.yml pour la valeur réelle passée en build-arg.
ARG API_URL=http://backend:5000/api
ENV API_URL=$API_URL
RUN npm run build

FROM node:20-slim AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY --from=builder /app/public ./public
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static

EXPOSE 3000
CMD ["node", "server.js"]
