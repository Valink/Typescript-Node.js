# Projet : Quiz Arena

Un jeu de quiz multijoueur en temps réel. Un animateur crée ses quiz dans un back-office, lance une partie et projette un code à l'écran. Les joueurs rejoignent la partie depuis leur téléphone et répondent à chaque question. L'animateur affiche ensuite la bonne réponse et le classement.

Le sujet vise une **tranche verticale** : la plus petite application qui traverse toutes les technologies du cours, de l'écran jusqu'à la base. Chaque fonctionnalité est volontairement minimale ; les améliorations sont en [bonus](#bonus).

**Pourquoi ce sujet**

* Il couvre tout le programme : TypeScript, API REST, PostgreSQL, MongoDB, authentification, temps réel.
* Il se teste à plusieurs, pour de vrai : les groupes jouent aux quiz des autres.
* Il se découpe naturellement entre les membres d'un groupe (back-office, écran joueur, API, temps réel).
* Il finit en tournoi le dernier après-midi.

## Fonctionnalités

| # | Fonctionnalité | Technologie travaillée |
| --- | --- | --- |
| A1 | L'animateur crée un compte et se connecte | JWT, hachage de mot de passe, PostgreSQL |
| A2 | Il liste, crée, renomme et supprime ses quiz | REST : GET, POST, PATCH, DELETE |
| A3 | Il ajoute, remplace et supprime des questions (2 à 4 choix, une bonne réponse) | REST : POST, PUT, DELETE ; validation Zod |
| A4 | Il lance une partie et obtient un code à 6 caractères | Partie en mémoire côté serveur |
| A5 | Il voit les joueurs arriver, affiche chaque question, puis la réponse et le classement | Socket.IO : rooms, diffusion |
| A6 | Il consulte l'historique de ses parties | MongoDB **ou** fichier plat |
| J1 | Le joueur rejoint une partie avec le code et un pseudo, sans compte | Socket.IO : accusé de réception |
| J2 | Il répond une fois par question et voit s'il a eu juste | Règles métier dans le domaine |
| J3 | Il voit le classement après chaque question et à la fin | Svelte, Tailwind |

**Règles du jeu, au plus simple.** Pas de minuteur : l'animateur fait avancer la partie avec un bouton. Une bonne réponse vaut 1 point. Un pseudo ne peut pas être pris deux fois dans une partie. Les parties en cours vivent en mémoire et sont enregistrées dans l'historique à la fin.

## Stack

| Brique | Choix |
| --- | --- |
| Langage | TypeScript strict partout (TypeScript 6 : les outils ESLint et svelte-check ne gèrent pas encore TypeScript 7) |
| Back | Node.js 24+, Express 5, Zod, Swagger UI, Socket.IO, `pg`, `mongodb`, `jose` |
| Front | Svelte 5, Tailwind CSS 4, Vite, `socket.io-client` |
| Données | PostgreSQL et MongoDB via `docker-compose.yml`, ou un fichier plat à la place de MongoDB |
| Qualité | ESLint + Prettier, `node:test`, `svelte-check` ; tests manuels de l'API avec Bruno et REST Client (`api-tests/`) |

## Architecture hexagonale

L'idée : le **cœur** de l'application (règles du jeu, cas d'utilisation) ne dépend d'aucune technologie. Il déclare ce dont il a besoin sous forme d'interfaces, les **ports**. Des **adaptateurs** branchent les technologies sur ces ports : Express et Socket.IO d'un côté (ce qui appelle l'application), PostgreSQL, MongoDB, fichiers, scrypt et JWT de l'autre (ce que l'application appelle). Un seul fichier, la **racine de composition**, choisit les adaptateurs.

```mermaid
flowchart LR
  subgraph entree [Adaptateurs d'entrée]
    HTTP[HTTP<br/>Express + Zod + Swagger]
    RT[Temps réel<br/>Socket.IO]
  end
  subgraph coeur [Cœur]
    APP[application/<br/>auth, quizzes, games]
    DOM[domain/<br/>Game, AppError]
    PORTS{{ports.ts<br/>interfaces}}
  end
  subgraph sortie [Adaptateurs de sortie]
    PG[(PostgreSQL)]
    MG[(MongoDB)]
    FILE[(Fichier JSON Lines)]
    SEC[scrypt + JWT]
  end
  HTTP --> APP
  RT --> APP
  APP --> DOM
  APP --> PORTS
  PG -. implémente .-> PORTS
  MG -. implémente .-> PORTS
  FILE -. implémente .-> PORTS
  SEC -. implémente .-> PORTS
```

La règle se vérifie en lisant les imports : `domain/` et `application/` n'importent jamais `express`, `pg`, `mongodb` ni `socket.io`.

```text
quiz-arena/
  shared/src/types.ts             contrat partagé : modèle, corps de requêtes, événements Socket.IO
  back/src/
    domain/                       game.ts (règles d'une partie), errors.ts (AppError)
    application/                  ports.ts (interfaces), auth.ts, quizzes.ts, games.ts (cas d'utilisation)
    adapters/
      http/                       app.ts (Express, Routers), validation.ts (Zod), openapi.ts (Swagger)
      socket.ts                   Socket.IO
      security.ts                 scrypt et JWT
      storage/                    postgres.ts, mongo-results.ts, file-results.ts
    config.ts                     variables d'environnement
    main.ts                       racine de composition : choisit et branche les adaptateurs
  back/test/game.test.ts          tests du domaine, sans base ni réseau
  front/src/
    ports.ts                      ce dont l'interface a besoin (Api, GameSocket)
    adapters/http-api.ts          implémentation de Api avec fetch
    composition.ts                racine de composition du front
    session.svelte.ts             jeton de l'animateur
    ui/                           composants Svelte
  examples/websocket-natif/       la même idée avec le WebSocket natif, pour comparer
  api-tests/                      tests manuels de l'API : bruno/ (collection Bruno) et quiz-arena.http (REST Client)
```

**Ce que l'architecture apporte, concrètement.** Passer l'historique de MongoDB à un fichier, c'est écrire un adaptateur de 25 lignes et changer `STORAGE=file` dans `back/.env` : ni le domaine, ni les routes, ni le front ne bougent. Les règles du jeu se testent en quelques lignes, sans base ni serveur.

## Choix techniques : les questions à se poser

### Pourquoi PostgreSQL, MongoDB et des fichiers plats ?

| Stockage | Ce qu'on y range | Pourquoi |
| --- | --- | --- |
| PostgreSQL | Comptes, quiz, questions | Données **reliées** (un quiz appartient à un compte, une question à un quiz) et **modifiées souvent**. Les clés étrangères et `ON DELETE CASCADE` garantissent la cohérence ; la contrainte `UNIQUE` empêche deux comptes avec le même e-mail. |
| MongoDB | Historique des parties | Un résultat est un **bloc écrit une fois et relu en entier**, jamais modifié, dont la forme peut évoluer (ajouter les réponses détaillées, des statistiques) sans migration. C'est exactement un document. |
| Fichier plat (JSON Lines) | Historique, à la place de MongoDB | Aucune installation, lisible à l'œil, suffisant pour un petit volume et un seul serveur. Limites : pas de requête ni d'index, lecture complète à chaque consultation, pas d'écriture concurrente depuis plusieurs serveurs. |

La bonne question n'est pas « quelle base est la meilleure ? » mais « quelle forme ont mes données et comment je les lis ? ». Dans un vrai projet de cette taille, PostgreSQL seul suffirait (il stocke aussi du JSON avec `jsonb`) : MongoDB est là pour comparer les deux modèles sur un cas où le document a du sens.

### Fichiers de fonctions ou classes ?

Le projet suit une règle simple :

* **Des fonctions** quand il n'y a pas d'état propre à protéger : les services (`createQuizService(repo)`) et les adaptateurs (`createPgQuizRepository(pool)`) sont des **fabriques** qui reçoivent leurs dépendances et renvoient un objet. Pas de `this` (donc pas de méthode qui perd son contexte quand on la passe en callback), et les dépendances sont visibles dans la signature.
* **Une classe** quand un objet a un état qui évolue et des règles à faire respecter sur cet état : `Game` (statut, question courante, scores, joueurs ayant répondu). Les champs `private` empêchent de modifier les scores sans passer par `answer()`. `AppError` est aussi une classe, parce qu'on la reconnaît avec `instanceof`.

Les deux approches sont valables ; ce qui compte est d'être cohérent dans un projet et de savoir justifier l'exception.

### C'est quoi un `Router` Express ?

Un `Router` est une **mini-application** : un groupe de routes avec ses propres middlewares, qu'on monte ensuite sous un préfixe.

```ts
const quizRouter = Router();
quizRouter.use(requireAuth);           // s'applique à toutes les routes de ce Router
quizRouter.get('/', listerMesQuiz);    // GET /api/quizzes
quizRouter.get('/:id', lireUnQuiz);    // GET /api/quizzes/3
app.use('/api/quizzes', quizRouter);   // le préfixe est donné une seule fois
```

Il sert à découper l'API par ressource (`auth`, `quizzes`, `questions`, `games`) et à protéger d'un coup tout un groupe de routes. Voir `back/src/adapters/http/app.ts`.

### Socket.IO ou WebSocket natif ?

Le projet utilise **Socket.IO**. Une partie est un groupe (une *room* par code de partie), le joueur attend une réponse à son action (pseudo déjà pris : un *accusé de réception*), les téléphones se déconnectent souvent (*reconnexion automatique*) et le Wi-Fi d'une école peut bloquer WebSocket (*repli en HTTP*). Socket.IO règle ces points sans code ; avec le WebSocket natif, il faudrait les écrire à la main. La comparaison détaillée et un exemple natif sont dans [examples/websocket-natif](examples/websocket-natif/README.md).

### Validation et documentation

Chaque entrée (corps HTTP, paramètre d'URL, événement Socket.IO) est validée par un schéma **Zod**. Les mêmes schémas produisent la documentation **Swagger** (`z.toJSONSchema`), servie sur http://localhost:3000/api/docs : changer un schéma met la documentation à jour.

## Modèle de données

```mermaid
erDiagram
  users ||--o{ quizzes : possede
  quizzes ||--o{ questions : contient
  users {
    int id PK
    text email
    text password_hash
  }
  quizzes {
    int id PK
    int owner_id FK
    text title
  }
  questions {
    int id PK
    int quiz_id FK
    text text
    text_array choices
    int answer
  }
```

Schéma et données de test : [db/init.sql](db/init.sql). Un résultat de partie, dans MongoDB (collection `results`) ou dans `data/results.jsonl` :

```json
{ "code": "K7Q2ZP", "quizId": 1, "quizTitle": "Les bases du web", "hostId": 1,
  "leaderboard": [{ "nickname": "Alice", "score": 3 }] }
```

## Contrat d'API

Les erreurs ont toujours la forme `{ "error": "message lisible" }`. Documentation interactive : `/api/docs`. Chaque route a sa requête prête à lancer dans `api-tests/bruno` (Bruno) et `api-tests/quiz-arena.http` (REST Client).

| Méthode | Route | Rôle | Succès |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Créer un compte `{ email, password }` → `{ token, user }` | 201 |
| POST | `/api/auth/login` | Se connecter → `{ token, user }` | 200 |
| GET | `/api/quizzes` | Mes quiz | 200 |
| POST | `/api/quizzes` | Créer un quiz `{ title }` | 201 |
| GET | `/api/quizzes/:id` | Un quiz et ses questions | 200 |
| PATCH | `/api/quizzes/:id` | Renommer `{ title }` (modification partielle) | 204 |
| DELETE | `/api/quizzes/:id` | Supprimer | 204 |
| POST | `/api/quizzes/:id/questions` | Ajouter `{ text, choices, answer }` | 201 |
| PUT | `/api/questions/:id` | Remplacer entièrement une question | 204 |
| DELETE | `/api/questions/:id` | Supprimer | 204 |
| POST | `/api/games` | Ouvrir une partie `{ quizId }` → `{ code }` | 201 |
| GET | `/api/games` | Historique de mes parties | 200 |

Toutes les routes sauf `auth` demandent l'en-tête `Authorization: Bearer <jeton>`. Codes d'erreur : 400 (entrée invalide), 401 (jeton absent ou invalide), 403 (quiz d'un autre animateur), 404, 409 (e-mail déjà utilisé).

## Événements temps réel (Socket.IO)

Définis une fois dans `shared/src/types.ts`, ce qui type à la fois le serveur et le client :

```ts
export interface ClientToServerEvents {
  join: (data: { code: string; nickname: string }, ack: (res: Ack) => void) => void;
  host: (data: { code: string; token: string }, ack: (res: Ack) => void) => void;
  next: (ack: (res: Ack) => void) => void;          // animateur : question → réponse → question suivante → fin
  answer: (choice: number, ack: (res: Ack) => void) => void;
}

export interface ServerToClientEvents {
  players: (nicknames: string[]) => void;
  question: (question: PublicQuestion) => void;    // sans la bonne réponse
  reveal: (data: { answer: number; leaderboard: LeaderboardEntry[] }) => void;
  end: (leaderboard: LeaderboardEntry[]) => void;
}
```

```mermaid
sequenceDiagram
  participant A as Animateur
  participant S as Serveur
  participant J as Joueurs
  A->>S: POST /api/games { quizId } → { code }
  A->>S: host { code, token }
  J->>S: join { code, nickname }
  S-->>A: players
  A->>S: next
  S-->>J: question (sans la réponse)
  J->>S: answer
  A->>S: next
  S-->>J: reveal (réponse + classement)
  A->>S: next … jusqu'à la fin
  S-->>J: end
  S->>S: enregistre le résultat (MongoDB ou fichier)
```

**Points de sécurité à vérifier en recette :** la bonne réponse ne part jamais vers un joueur avant `reveal` ; seul l'animateur de la partie peut envoyer `next` ; chaque événement reçu est validé comme un corps HTTP.

## Jalons

| Jalon | Fin du… | Livré |
| --- | --- | --- |
| J1 | Jour 1 | Monorepo sur GitHub, `AGENTS.md`, TypeScript strict, ESLint + Prettier. Types partagés. Écrans Svelte sur une API simulée (un faux adaptateur de `Api`) |
| J2 | Jour 2 | Docker, architecture hexagonale en place, CRUD des quiz et questions sur PostgreSQL, Zod et Swagger, front branché |
| J3 | Jour 3 | Comptes et JWT, une partie complète en Socket.IO, historique dans MongoDB ou un fichier |
| J4 | Jour 4 midi | Tests du domaine, issues de la recette croisée traitées, étiquette `v1.0` |

### Répartition conseillée dans un groupe de 4

| Personne | Jour 1 | Jour 2 | Jour 3 | Jour 4 |
| --- | --- | --- | --- | --- |
| 1 | Types partagés, monorepo | Ports, services, routes quiz | Auth et JWT | Tests |
| 2 | Écrans back-office | Câblage back-office | Écran animateur en direct | Historique |
| 3 | Écran joueur | Routes questions, Zod, Swagger | Adaptateur Socket.IO, domaine `Game` | Robustesse temps réel |
| 4 | Outillage, `AGENTS.md`, faux adaptateur | Docker, adaptateurs PostgreSQL | Écran joueur en direct, MongoDB ou fichier | Recette, finitions |

## Travailler en équipe avec Git et l'IA

1. Une issue GitHub par fonctionnalité, reprenant son identifiant (A3, J2…).
2. Une branche par issue : `feat/a3-questions`, `fix/pseudo-en-double`.
3. Des commits au format `type(portée): message`, par exemple `feat(back): route PUT des questions`.
4. Une pull request relue par une autre personne avant la fusion. `main` est protégée.
5. On récupère `main` souvent (`git pull --rebase`) pour limiter les conflits.

Le fichier [AGENTS.md](AGENTS.md) de la solution de référence sert d'exemple : commandes, architecture et conventions que l'IA de code lit avant d'écrire.

## Livrables

* Le dépôt GitHub avec l'étiquette `v1.0`, des issues et des pull requests relues.
* Un `README.md` : lancement en moins de 5 commandes, capture d'écran, choix techniques justifiés (voir les questions ci-dessus).
* Le fichier `AGENTS.md` à jour.
* Une démonstration de 10 minutes le jour 4.

## Grille d'évaluation

| Critère | Points | Ce qui est vérifié |
| --- | --- | --- |
| Fonctionnalités | 6 | A1 à A6 et J1 à J3 marchent en démonstration |
| Architecture | 3 | Domaine et application sans import technique, ports respectés, racine de composition |
| TypeScript | 2 | `strict`, aucun `any`, types partagés utilisés des deux côtés |
| API REST | 3 | Méthodes et codes HTTP justes, validation Zod, Swagger à jour |
| Sécurité | 2 | Mots de passe hachés, JWT vérifié, 403 entre animateurs, SQL paramétré, réponse jamais divulguée |
| Temps réel | 2 | Partie fluide à plusieurs, événements validés |
| Qualité et équipe | 2 | ESLint et Prettier passent, tests du domaine, pull requests relues |
| **Total** | **20** | |

## Bonus

Tout ce que la tranche verticale laisse de côté :

* **Minuteur** par question, et score selon la vitesse (temps mesuré par le serveur, jamais envoyé par le client).
* **Déconnexions** : un joueur qui recharge la page retrouve sa place ; l'animateur qui recharge retrouve la partie.
* **Statistiques** : taux de réussite par question, avec une agrégation MongoDB.
* **Réordonner** les questions, ajouter une description aux quiz.
* **Édition collaborative** d'un quiz avec Yjs.
* **Intégration continue** : GitHub Actions qui lance lint, typecheck et tests à chaque pull request.
* **Déploiement** : images Docker du back et du front.

## Variantes du sujet

Ces sujets réutilisent exactement la même architecture (CRUD + compte + room temps réel + historique) :

| Sujet | Back-office | Temps réel |
| --- | --- | --- |
| Sondages en direct | Créer des sondages | Voter, résultats en direct |
| Estimation agile | Créer des user stories | Chacun vote sa carte, révélation simultanée |
| Rétrospective d'équipe | Créer des modèles de rétro | Post-its partagés, votes |
