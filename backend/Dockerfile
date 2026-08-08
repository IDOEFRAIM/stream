# Image unique pour l'API ET le worker (voir docker-compose.yml) : même
# code, mêmes dépendances (dont ffmpeg) — seule la commande de démarrage
# diffère entre les deux services. Évite de maintenir deux images dupliquées.
FROM node:20-slim

# ffmpeg n'est pas inclus dans l'image node de base : requis par
# fluent-ffmpeg pour tout le pipeline de transcodage (src/utils/transcode.js)
RUN apt-get update && \
    apt-get install -y --no-install-recommends ffmpeg && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

RUN mkdir -p storage

ENV NODE_ENV=production
EXPOSE 5000

# Commande par défaut = API. Le service "worker" du docker-compose surcharge
# avec `command: node src/worker.js`.
CMD ["node", "server.js"]
