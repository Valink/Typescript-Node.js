# Quiz Arène

Jeu de quiz multijoueur en temps réel. Monorepo npm : `shared/` (types), `back/` (API + WebSocket), `front/` (Vite).
Le sujet complet et le contrat d'API sont dans `projet.md`.

## Commandes

- `docker compose up -d` : PostgreSQL (5432), MongoDB (27017), Adminer (8080)
- `npm run dev` : back (port 3000) et front (port 5173, qui relaie /api et /ws vers le back)
- `npm test` : tests du back avec `node:test`
- `npm run typecheck` : `tsc --noEmit` dans chaque paquet
- `npm run lint` : Biome. `npm run format` corrige la mise en forme
- Avant de proposer une modification : `npm run typecheck`, `npm run lint` et `npm test` doivent passer.

## Architecture

- `shared/src/types.ts` : seule source des types échangés (modèle REST, corps de requêtes, messages WebSocket).
  Uniquement des types, importés avec `import type`.
- `back/src/app.ts` : Express, routes montées sous `/api`, middleware d'erreurs en dernier.
- `back/src/routes/` : une route = valider l'entrée, appeler le dépôt ou la partie, répondre.
- `back/src/repositories/` : SQL PostgreSQL. `back/src/db/` : connexions PostgreSQL et MongoDB.
- `back/src/game/game.ts` : règles d'une partie, sans réseau ni base (testées dans `back/test/game.test.ts`).
- `back/src/realtime/websocket.ts` : traduit les messages WebSocket en appels à `Game`.
- `front/src/play/` : écran joueur. `front/src/admin/` : back-office. `front/src/api.ts` : client HTTP typé.

## Conventions

- TypeScript strict, aucun `any`. Le back est exécuté directement par Node.js : pas d'`enum`, pas de `namespace`,
  pas de propriétés de paramètres de constructeur, imports relatifs avec l'extension `.ts`.
- Toute entrée (corps HTTP, paramètre d'URL, message WebSocket) est validée avec Zod dans `back/src/validation.ts`,
  et chaque schéma est relié à son type partagé par `satisfies z.ZodType<…>`.
- Erreurs d'API : lever `HttpError(status, message)` ; la réponse a toujours la forme `{ "error": string }`.
- SQL : requêtes paramétrées uniquement (`$1`, `$2`), jamais de concaténation de valeurs.
- Ne jamais envoyer `isCorrect` à un joueur avant la fin d'une question. Le temps de réponse est mesuré par le serveur.
- Front : créer le DOM avec `h()` de `front/src/dom.ts`, jamais avec `innerHTML`.
- Textes de l'interface et messages d'erreur en français.
