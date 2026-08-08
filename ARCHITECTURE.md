# Architecture StreamWA — directives techniques

Architecture découplée à trois rôles distincts. Chaque section ci-dessous est une règle à faire respecter en revue de code, pas une suggestion.

## 1. Qui a le droit de faire quoi

| | Next.js (`/frontend`) | Express (`/backend`) | Worker (`/backend`, process séparé) |
|---|---|---|---|
| Sert l'UI, le SSR, le SEO | ✅ | ❌ | ❌ |
| Accès direct à MongoDB/Mongoose | **❌ interdit** | ✅ | ✅ (lecture/écriture des statuts) |
| Manipulation de fichiers volumineux | ❌ | Réception (multer) uniquement | ✅ (ffmpeg) |
| Lance ffmpeg / transcodage | **❌ interdit** | **❌ interdit** (délègue) | ✅ |
| Vérifie les JWT | ❌ (fait confiance au cookie httpOnly) | ✅ (source de vérité) | — |
| Sert les fichiers média (HLS, pubs, teasers) | ❌ | ✅ (`/media`, `/ads-media`, `/teasers-media`) | ❌ |

**Règle non négociable :** si un fichier sous `frontend/` importe `mongoose`, `multer`, `fluent-ffmpeg` ou fait un `require('fs')` pour autre chose que lire un fichier de config, c'est un bug d'architecture — pas une optimisation. Vérifié à chaque revue via :

```bash
grep -rn "mongoose\|multer\|fluent-ffmpeg" frontend/app frontend/components frontend/lib frontend/providers
```

Audit actuel : **zéro occurrence**, confirmé.

### Comment Next.js parle à Express — trois canaux, jamais un quatrième

1. **Lecture (Server Components)** — `frontend/lib/api.js`, `import 'server-only'`, `fetch()` typé vers `API_URL`. Jamais de `fetch` ad hoc ailleurs dans une page.
2. **Écriture (Server Actions)** — `frontend/app/actions/*.js` (`'use server'`), rejouent la même logique `lib/api.js`. Pour un formulaire avec fichier léger (image bannière, candidature texte), `FormData` passe nativement dans une Server Action.
3. **Upload volumineux avec barre de progression (Route Handlers proxy)** — `frontend/app/api/admin/{videos,teasers}/route.js`. Le navigateur ne peut pas obtenir de `%` de progression depuis une Server Action ; ces routes relaient `request.body` en **streaming** (`duplex: 'half'`) vers Express, sans jamais bufferiser le fichier en mémoire côté Next.js.

Aucun autre point de contact n'existe. Un futur besoin ("il faut que le front lise directement telle collection") doit passer par une nouvelle route Express + fonction `lib/api.js`, jamais par un accès Mongo direct dans `frontend/`.

## 2. Structure de dossiers

```
stream/
├── docker-compose.yml        # orchestration complète (mongo, redis, backend, worker, frontend)
├── ARCHITECTURE.md           # ce document
│
├── backend/                  # API + worker — SEUL propriétaire de MongoDB et du disque média
│   ├── Dockerfile            # image unique, utilisée par les services `backend` ET `worker`
│   ├── server.js             # entrypoint API (Express, écoute HTTP)
│   ├── src/
│   │   ├── worker.js         # entrypoint WORKER (BullMQ, aucune écoute HTTP)
│   │   ├── config/
│   │   │   ├── db.js         # connexion Mongoose (utilisée par API ET worker, séparément)
│   │   │   └── paths.js      # racines de stockage partagées (disque commun API/worker)
│   │   ├── queues/
│   │   │   ├── connection.js # client ioredis partagé
│   │   │   └── mediaQueue.js # définition de la file BullMQ + fonctions enqueue*()
│   │   ├── models/           # Mongoose — jamais importés hors de backend/
│   │   ├── controllers/      # HTTP uniquement : valide, enqueue si lourd, répond vite
│   │   ├── middleware/       # auth (JWT), upload (multer), rate limiting
│   │   ├── routes/
│   │   └── utils/transcode.js # fonctions ffmpeg pures, appelées UNIQUEMENT par worker.js
│   └── storage/               # volume Docker `media_storage` en conteneurisé
│
└── frontend/                  # Next.js App Router — UI/SEO uniquement, zéro accès données direct
    ├── Dockerfile             # build multi-étapes, sortie `standalone`
    ├── app/
    │   ├── actions/           # Server Actions (écritures)
    │   ├── api/admin/         # Route Handlers = proxy streaming uniquement (pas de logique métier)
    │   └── .../page.js        # Server Components (lectures via lib/api.js)
    ├── components/            # Client Components (interactivité)
    ├── lib/
    │   ├── api.js             # 'server-only' — unique point de sortie HTTP vers Express
    │   └── session.js         # lit le cookie httpOnly, revalide contre /auth/me
    └── providers/              # contextes React (état UI pur, jamais de données serveur)
```

## 3. Résilience : pourquoi BullMQ change tout

**Avant** (rejeté) : chaque upload lançait `ffmpeg` directement dans le process Express qui répond aux requêtes HTTP. Ça fonctionnait, mais :
- un redémarrage du serveur API pendant un transcodage perdait le job silencieusement (vidéo bloquée en `processing` pour toujours) ;
- 10 uploads simultanés = 10 process ffmpeg concurrents sur la même machine que l'API, avec un risque réel de saturation CPU/mémoire qui dégraderait les temps de réponse HTTP pour tout le monde ;
- aucun retry automatique sur échec transitoire (disque plein temporaire, pic CPU).

**Maintenant** : `backend/src/controllers/*.js` ne fait qu'empiler un job (`enqueueVideoTranscode`, `enqueueAdCompress`, `enqueueTeaserCompress`) dans Redis via BullMQ et répond en `202 Accepted`. Le traitement réel vit dans `backend/src/worker.js`, un **process Node séparé** (conteneur Docker séparé en prod) :

- **Isolation** : un ffmpeg qui plante ou qui sature ne peut jamais affecter la capacité de l'API à répondre aux requêtes HTTP — ce sont deux processus, potentiellement deux machines.
- **Persistance** : les jobs vivent dans Redis, pas en mémoire du process API. Si le worker crashe en plein traitement, le job reste dans la file et sera repris par une autre instance de worker au redémarrage.
- **Retry automatique** : `attempts: 3` avec backoff exponentiel (15s/30s/60s) — un échec transitoire (ex: source temporairement verrouillée) ne condamne pas la campagne/vidéo au premier essai. Le statut Mongo ne passe à `failed` qu'après épuisement des tentatives (`worker.on('failed', ...)`, voir `src/worker.js`).
- **Scaling indépendant** : `docker compose up --scale worker=3` ajoute de la capacité de transcodage sans toucher à l'API. `WORKER_CONCURRENCY` plafonne le nombre de ffmpeg simultanés *par instance* de worker — le vrai levier anti-surcharge, découplé du trafic HTTP entrant.

## 4. Circulation de l'authentification inter-services

```
Navigateur                    Next.js (serveur)                 Express
    │                               │                               │
    │  POST /login (form)           │                               │
    ├──────────────────────────────►│                               │
    │                               │  POST /api/auth/login         │
    │                               ├──────────────────────────────►│
    │                               │◄──────────────────────────────┤
    │                               │  { token, user }               │
    │                               │  cookies().set('streamwa_token',│
    │  Set-Cookie: streamwa_token   │   token, { httpOnly: true })   │
    │◄──────────────────────────────┤                               │
    │  (httpOnly — invisible en JS) │                               │
    │                               │                               │
    │  GET /admin/upload            │                               │
    ├──────────────────────────────►│                               │
    │  (cookie envoyé auto par le   │  GET /api/auth/me              │
    │   navigateur, même origine)   │  Authorization: Bearer <token> │
    │                               ├──────────────────────────────►│
    │                               │◄──────────────────────────────┤
    │                               │  { role: 'admin', ... }        │
    │  HTML déjà autorisé           │  (revalidé, jamais décodé      │
    │◄──────────────────────────────┤   localement — voir session.js)│
```

Points de validation :

- **Le cookie de session ne quitte jamais l'origine Next.js.** Express ne le voit jamais, ne le lit jamais, n'a pas besoin de `credentials: true` dans sa config CORS. C'est pour ça que `cors({ origin: CLIENT_URL })` (sans `credentials`) suffit — durci en plus pour refuser tout `origin` non explicite (voir `backend/src/app.js`, qui lève une erreur au démarrage si `CLIENT_URL` n'est pas défini).
- **Le JWT circule en clair uniquement serveur-à-serveur** (Next.js → Express, `Authorization: Bearer`), jamais exposé au navigateur sous une forme lisible par JS. `lib/session.js` ne décode jamais le token localement : chaque page qui a besoin du rôle utilisateur **revalide contre `/api/auth/me`**, donc une révocation côté Express (utilisateur désactivé) prend effet immédiatement, pas seulement à l'expiration du JWT.
- **Double gate sur les routes admin** : `middleware.js` (edge, optimiste — juste "y a-t-il un cookie ?") pour un rejet rapide, puis chaque page serveur (`getCurrentUser()`) refait l'appel `/auth/me` — c'est CETTE seconde vérification qui fait autorité, jamais la première.
- **Upload volumineux** : le cookie httpOnly reste protégé même pour l'upload streamé — les routes proxy (`app/api/admin/*/route.js`) lisent le cookie côté serveur Next.js et l'attachent en Bearer avant de relayer vers Express ; le navigateur ne manipule jamais le token, seulement le flux de bytes du fichier.

## 5. Démarrage local

```bash
docker compose up --build
```

Lance mongo, redis, l'API (`:5000`), le worker (aucun port exposé, consommateur silencieux), et le frontend (`:3000`). `backend/.env` (non commité) pilote la config réelle — `docker-compose.yml` ne surcharge que `REDIS_URL` (résolution DNS interne au réseau Docker) et `WORKER_CONCURRENCY`.

Pour développer sans Docker (hot-reload plus rapide) : `npm run dev` dans `backend/`, `npm run worker:dev` dans `backend/` (deuxième terminal), `npm run dev` dans `frontend/` — nécessite Mongo/Redis accessibles en local (Atlas + Redis local, ou `docker compose up mongo redis` seuls).
