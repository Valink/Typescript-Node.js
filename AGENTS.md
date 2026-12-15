# Quiz Arena

Jeu de quiz multijoueur en temps réel, version minimale (tranche verticale). Monorepo npm : `shared/` (types), `back/` (API + Socket.IO), `front/` (Svelte + Tailwind). Le sujet et le contrat d'API sont dans `projet.md`.

## Commandes

- `docker compose up -d` : PostgreSQL, MongoDB, Adminer (projet Docker `quiz-arena`)
- `npm run dev` : back (port 3000, Swagger sur /api/docs) et front (port 5173, qui relaie /api et /socket.io)
- `npm test` : tests du domaine avec `node:test`
- `npm run typecheck` : `tsc` (shared, back) et `svelte-check` (front)
- `npm run lint` : ESLint. `npm run format` : Prettier
- `api-tests/` : tests manuels de l'API, collection Bruno (`bruno/`, rejouable avec `npx @usebruno/cli run --env local`) et fichier REST Client (`quiz-arena.http`). Une nouvelle route s'y ajoute aussi.
- Avant de proposer une modification : `npm run typecheck`, `npm run lint` et `npm test` doivent passer.

## Architecture hexagonale

- `shared/src/types.ts` : seule source des types échangés (modèle, corps de requêtes, événements Socket.IO). Uniquement des types, importés avec `import type`.
- `back/src/domain/` : règles métier pures (`Game`, `AppError`). N'importe rien de technique.
- `back/src/application/` : `ports.ts` (interfaces des dépôts et services techniques) et les cas d'utilisation (`createAuthService`, `createQuizService`, `createGameService`). N'importe ni Express, ni `pg`, ni `mongodb`, ni Socket.IO.
- `back/src/adapters/` : `http/` (Express, Zod, Swagger), `socket.ts` (Socket.IO), `security.ts` (scrypt, JWT), `storage/` (PostgreSQL, MongoDB, fichier).
- `back/src/main.ts` : racine de composition, seul endroit qui choisit les adaptateurs (`STORAGE=mongo|file`).
- `front/src/ports.ts`, `front/src/adapters/`, `front/src/composition.ts` : même principe côté front. Les composants de `front/src/ui/` n'importent que `composition.ts` et les types.

## Conventions

- TypeScript strict, aucun `any`. Le back est exécuté directement par Node.js : pas d'`enum`, pas de `namespace`, pas de propriétés de paramètres de constructeur, imports relatifs avec l'extension `.ts`.
- Fabriques de fonctions (`createXxx(dépendances)`) pour les services et les adaptateurs ; une classe seulement pour un objet à état protégé (`Game`).
- Toute entrée (corps HTTP, paramètre d'URL, événement Socket.IO) est validée avec Zod. Une nouvelle route s'ajoute aussi dans `adapters/http/openapi.ts`.
- Erreurs : le domaine et l'application lèvent `AppError(kind, message)` ; l'adaptateur HTTP la traduit en code et répond `{ "error": string }`.
- SQL : requêtes paramétrées uniquement (`$1`, `$2`), jamais de concaténation de valeurs.
- Ne jamais envoyer la bonne réponse (`answer`) à un joueur avant l'événement `reveal`.
- Rester minimal : pas de fonctionnalité hors du sujet sans la demander (les améliorations sont listées en bonus dans `projet.md`).
- Textes de l'interface et messages d'erreur en français.
