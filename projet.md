# Projet : Quiz Arène

Un jeu de quiz multijoueur en temps réel. Un animateur crée ses quiz dans un back-office, lance une partie et projette un code à l'écran. Les joueurs rejoignent la partie depuis leur téléphone, répondent le plus vite possible, et le classement s'affiche en direct après chaque question.

**Pourquoi ce sujet**

* Il couvre tout le programme : TypeScript, API REST, deux bases de données, authentification, temps réel.
* Il se teste à plusieurs, pour de vrai : une partie n'a de sens qu'avec des joueurs, donc les groupes jouent aux quiz des autres.
* Il se découpe naturellement entre les membres d'un groupe (back-office, front-office, API, temps réel), ce qui oblige à travailler sur un même dépôt avec Git.
* Il finit en tournoi le dernier après-midi.

## Fonctionnalités

### Animateur (back-office)

| # | En tant qu'animateur, je veux… | Niveau |
| --- | --- | --- |
| A1 | créer un compte et me connecter | Obligatoire |
| A2 | lister, créer, renommer et supprimer mes quiz | Obligatoire |
| A3 | ajouter, modifier, réordonner et supprimer les questions d'un quiz (2 à 4 choix, une bonne réponse, une durée) | Obligatoire |
| A4 | lancer une partie et obtenir un code à 6 caractères | Obligatoire |
| A5 | voir les joueurs arriver, puis passer d'une question à l'autre | Obligatoire |
| A6 | consulter l'historique de mes parties et le classement final de chacune | Attendu |
| A7 | voir, pour chaque question, le taux de bonnes réponses | Attendu |

### Joueur (front-office)

| # | En tant que joueur, je veux… | Niveau |
| --- | --- | --- |
| J1 | rejoindre une partie avec un code et un pseudo, sans créer de compte | Obligatoire |
| J2 | voir la question, les choix et le temps restant | Obligatoire |
| J3 | répondre une seule fois par question | Obligatoire |
| J4 | savoir si j'ai eu juste et voir le classement après chaque question | Obligatoire |
| J5 | voir le podium final | Attendu |
| J6 | retrouver ma partie si je recharge la page | Bonus |

**Règle de score.** Une bonne réponse rapporte entre 500 et 1 000 points selon la vitesse : `500 + 500 × (temps restant / durée)`, arrondi à l'entier. Une mauvaise réponse ou une absence de réponse rapporte 0.

## Architecture

```mermaid
flowchart LR
  subgraph Navigateur
    BO[Back-office<br/>animateur]
    FO[Front-office<br/>joueur]
  end
  subgraph back [Serveur Node.js]
    API[API REST<br/>Express 5]
    WS[Serveur WebSocket<br/>ws]
    MEM[(Parties en cours<br/>en mémoire)]
  end
  PG[(PostgreSQL<br/>comptes, quiz, questions)]
  MG[(MongoDB<br/>historique des parties)]

  BO -- HTTP + JWT --> API
  BO -- WebSocket --> WS
  FO -- WebSocket --> WS
  API --> PG
  WS --> MEM
  WS -- fin de partie --> MG
  API --> MG
```

**Pourquoi deux bases ?** Les comptes, quiz, questions et choix sont des données relationnelles, liées par des clés étrangères, qu'on modifie souvent : PostgreSQL. Une partie terminée est un bloc qu'on écrit une fois et qu'on relit en entier (joueurs, réponses, scores), dont la forme peut évoluer : un document MongoDB.

**Pourquoi garder les parties en cours en mémoire ?** Une partie dure quelques minutes et chaque réponse doit être traitée en quelques millisecondes. Une `Map` dans le processus Node.js suffit ; on l'écrit dans MongoDB à la fin.

### Structure du dépôt

```text
quiz-arene/
  package.json          workspaces npm : shared, back, front
  AGENTS.md             consignes pour l'IA de code
  docker-compose.yml    PostgreSQL, MongoDB, Adminer
  db/init.sql           schéma et données de test
  shared/
    src/types.ts        types partagés : modèle, DTO, messages temps réel
  back/
    src/
      server.ts         démarrage HTTP + WebSocket
      app.ts            configuration d'Express
      routes/           auth.ts, quizzes.ts, questions.ts, games.ts
      services/         logique métier (score, parties)
      db/               pg.ts, mongo.ts
      realtime/         serveur WebSocket, salons de partie
    test/
  front/                application Vite + TypeScript
    src/
      api/              client HTTP typé
      admin/            back-office
      play/             front-office
```

Le dossier `shared/` est le cœur du travail en équipe : front et back importent les mêmes types. Si quelqu'un change un type, le compilateur signale immédiatement tout ce qui ne suit plus, des deux côtés.

### Stack imposée et libertés

| Brique | Imposé | Libre |
| --- | --- | --- |
| Langage | TypeScript en mode `strict`, aucun `any` explicite | — |
| Back | Node.js LTS, Express 5, `pg`, `mongodb`, `ws` | Validation (Zod conseillé), JWT (`jose` conseillé) |
| Front | Vite + TypeScript | Vanilla TS ou framework (React, Vue, Svelte) si tout le groupe le maîtrise |
| Données | PostgreSQL et MongoDB via `docker-compose.yml` | ORM (Drizzle, Prisma) en bonus seulement : le SQL écrit à la main est attendu d'abord |
| Qualité | ESLint ou Biome, `node:test` | Tests du front |

## Modèle de données

### PostgreSQL

Le schéma complet et des données de test sont dans [db/init.sql](db/init.sql).

```mermaid
erDiagram
  users ||--o{ quizzes : possede
  quizzes ||--o{ questions : contient
  questions ||--|{ choices : propose
  users {
    int id PK
    text email
    text password_hash
    text display_name
  }
  quizzes {
    int id PK
    int owner_id FK
    text title
    text description
  }
  questions {
    int id PK
    int quiz_id FK
    int position
    text text
    int time_limit_s
  }
  choices {
    int id PK
    int question_id FK
    text label
    bool is_correct
  }
```

### MongoDB : collection `games`

```json
{
  "code": "K7Q2ZP",
  "quizId": 1,
  "quizTitle": "Les bases du web",
  "hostId": 1,
  "startedAt": "2026-12-17T14:05:00Z",
  "endedAt": "2026-12-17T14:12:30Z",
  "questions": [{ "id": 3, "text": "Quel code HTTP signifie « ressource créée » ?" }],
  "players": [{ "nickname": "Alice", "score": 2840 }],
  "answers": [
    { "questionId": 3, "nickname": "Alice", "choiceId": 11, "correct": true, "timeMs": 2150, "points": 946 }
  ]
}
```

## Contrat d'API

Toutes les routes répondent en JSON. Les erreurs ont toujours la forme `{ "error": "message lisible" }`.

| Méthode | Route | Auth | Rôle | Succès |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | — | Créer un compte animateur | 201 |
| POST | `/api/auth/login` | — | Obtenir un jeton `{ token }` | 200 |
| GET | `/api/me` | JWT | Profil de l'animateur connecté | 200 |
| GET | `/api/quizzes` | JWT | Mes quiz | 200 |
| GET | `/api/quizzes/:id` | JWT | Un quiz avec ses questions et ses choix | 200 |
| POST | `/api/quizzes` | JWT | Créer un quiz | 201 |
| PATCH | `/api/quizzes/:id` | JWT | Modifier titre ou description | 200 |
| PUT | `/api/quizzes/:id` | JWT | Remplacer le quiz entier, questions comprises | 200 |
| DELETE | `/api/quizzes/:id` | JWT | Supprimer un quiz | 204 |
| POST | `/api/quizzes/:id/questions` | JWT | Ajouter une question | 201 |
| PATCH | `/api/questions/:id` | JWT | Modifier une question | 200 |
| DELETE | `/api/questions/:id` | JWT | Supprimer une question | 204 |
| POST | `/api/games` | JWT | Ouvrir une partie `{ quizId }` → `{ code }` | 201 |
| GET | `/api/games/:code` | — | Vérifier qu'une partie existe et attend des joueurs | 200 / 404 |
| GET | `/api/games` | JWT | Historique de mes parties (MongoDB) | 200 |
| GET | `/api/health` | — | Supervision | 200 |

Un animateur qui accède au quiz d'un autre reçoit **403**. Un quiz inexistant renvoie **404**. Un corps invalide renvoie **400** avec un message qui dit quel champ pose problème.

## Protocole temps réel

Une seule connexion WebSocket sur `/ws`. Chaque message est un objet JSON avec un champ `type`. Le protocole est défini une fois dans `shared/src/types.ts`, sous forme d'unions discriminées :

```ts
// shared/src/types.ts (extrait)
export interface PublicQuestion {
  id: number;
  text: string;
  timeLimitS: number;
  choices: { id: number; label: string }[]; // jamais isCorrect ici !
}

export interface LeaderboardEntry { nickname: string; score: number }

export type ClientMessage =
  | { type: 'join'; code: string; nickname: string }
  | { type: 'host:open'; code: string; token: string }
  | { type: 'host:next' }
  | { type: 'answer'; questionId: number; choiceId: number };

export type ServerMessage =
  | { type: 'joined'; code: string; quizTitle: string; players: string[] }
  | { type: 'player-joined'; nickname: string }
  | { type: 'player-left'; nickname: string }
  | { type: 'question'; question: PublicQuestion; index: number; total: number; remainingMs: number }
  | { type: 'answer-received' }
  | { type: 'answer-count'; count: number; total: number } // pour l'animateur
  | {
      type: 'question-end';
      correctChoiceId: number;
      leaderboard: LeaderboardEntry[];
      you?: { points: number; score: number; rank: number }; // pour chaque joueur
      isLast: boolean;
    }
  | { type: 'game-end'; leaderboard: LeaderboardEntry[] }
  | { type: 'error'; message: string };
```

Le serveur envoie le **temps restant** (`remainingMs`) plutôt qu'une heure de fin : l'horloge d'un téléphone peut avoir plusieurs secondes d'écart avec celle du serveur.

Grâce au champ `type`, un `switch (message.type)` donne à TypeScript le type exact de chaque branche, et l'oubli d'un cas peut être détecté à la compilation.

**Déroulé d'une partie**

```mermaid
sequenceDiagram
  participant A as Animateur
  participant S as Serveur
  participant J as Joueurs
  A->>S: POST /api/games { quizId }
  S-->>A: 201 { code }
  A->>S: WS host:open { code, token }
  J->>S: WS join { code, nickname }
  S-->>A: player-joined
  A->>S: host:next
  S-->>J: question (sans la bonne réponse)
  J->>S: answer
  S-->>J: answer-received
  Note over S: fin du temps ou tout le monde a répondu
  S-->>J: question-end + classement
  A->>S: host:next (… jusqu'à la dernière question)
  S-->>J: game-end
  S->>S: enregistre la partie dans MongoDB
```

**Pièges à éviter, et à vérifier en recette**

* La bonne réponse ne doit jamais partir vers le navigateur d'un joueur avant la fin de la question : elle serait lisible dans les outils de développement.
* Le serveur calcule le temps de réponse lui-même : un horodatage envoyé par le client est falsifiable.
* Un joueur ne répond qu'une fois par question, et pas après la fin du temps.
* Deux joueurs ne peuvent pas prendre le même pseudo dans une partie.
* Un message mal formé ne doit pas faire tomber le serveur : on le valide comme un corps de requête HTTP.

## Jalons

Chaque jalon correspond à la fin d'une journée et se vérifie en démonstration rapide au formateur.

| Jalon | Fin du… | Livré |
| --- | --- | --- |
| J1 | Jour 1 | Monorepo sur GitHub, `main` protégée, `AGENTS.md`, TypeScript strict + linter. Types partagés écrits. Écrans du back-office et du front-office sur données simulées |
| J2 | Jour 2 | Docker lancé, API CRUD des quiz et questions sur PostgreSQL, validation des entrées, back-office branché sur l'API |
| J3 | Jour 3 | Comptes et JWT, quiz protégés par propriétaire. Une partie complète se joue en WebSocket. Parties enregistrées dans MongoDB |
| J4 | Jour 4 midi | Tests de l'API et du calcul de score, issues de la recette croisée traitées, étiquette `v1.0` |

### Répartition conseillée dans un groupe de 4

| Personne | Jour 1 | Jour 2 | Jour 3 | Jour 4 |
| --- | --- | --- | --- | --- |
| 1 | Types partagés, monorepo | Routes quiz | Auth et JWT | Tests API |
| 2 | Écrans back-office | Câblage back-office | Écran animateur en direct | Historique, stats |
| 3 | Écrans front-office | Routes questions | Serveur WebSocket | Robustesse temps réel |
| 4 | Outillage, `AGENTS.md`, mock | Docker, `pg`, données de test | Écran joueur en direct, MongoDB | Recette, finitions |

Chacun relit au moins une pull request d'un autre membre par demi-journée. Dans le groupe de 3, la personne 4 est répartie entre les autres.

## Travailler en équipe avec Git et l'IA

**Flux Git**

1. Une issue GitHub par fonctionnalité, reprenant son identifiant (A3, J2…).
2. Une branche par issue : `feat/a3-edition-questions`, `fix/score-negatif`.
3. Des commits courts au format `type(portée): message`, par exemple `feat(back): route PATCH des questions`.
4. Une pull request relue par une autre personne avant la fusion. `main` est protégée : pas de push direct.
5. On récupère `main` souvent (`git pull --rebase`) pour limiter les conflits.

**AGENTS.md minimal à compléter par le groupe**

```markdown
# Quiz Arène

## Commandes
- `docker compose up -d` : bases de données
- `npm run dev` : back et front en mode développement
- `npm test` : tests
- `npm run lint` : linter

## Conventions
- TypeScript strict, pas de `any`.
- Tous les types échangés entre front et back viennent de `shared/src/types.ts`.
- SQL : requêtes paramétrées uniquement (`$1`, `$2`), jamais de concaténation.
- Erreurs d'API : `{ "error": string }` avec le bon code HTTP.
- Ne jamais envoyer `is_correct` au front-office.

## Architecture
(à compléter : rôle de chaque dossier)
```

## Livrables

* Le dépôt GitHub avec l'étiquette `v1.0`, des issues et des pull requests relues.
* Un `README.md` : lancement du projet en moins de 5 commandes, capture d'écran, choix techniques.
* Le fichier `AGENTS.md` à jour.
* Une démonstration de 10 minutes le jour 4.

## Grille d'évaluation

| Critère | Points | Ce qui est vérifié |
| --- | --- | --- |
| Fonctionnalités obligatoires | 6 | A1 à A5 et J1 à J4 marchent en démonstration |
| Qualité TypeScript | 3 | `strict`, aucun `any`, types partagés réellement utilisés des deux côtés |
| API REST | 3 | Méthodes et codes HTTP justes, validation, erreurs cohérentes, contrat respecté |
| Sécurité | 2 | Mots de passe hachés, JWT vérifié, 403 entre animateurs, SQL paramétré, réponse jamais divulguée |
| Temps réel | 2 | Partie fluide à plusieurs, pas de plantage sur message invalide ou déconnexion |
| Tests | 1 | `npm test` passe, le calcul du score est testé |
| Travail en équipe | 2 | Branches, pull requests relues, commits lisibles, `AGENTS.md` utile |
| Fonctionnalités attendues et bonus | 1 | A6, A7, J5, bonus |
| **Total** | **20** | |

## Bonus

À choisir par les groupes en avance, le jour 4 au matin :

* **Édition collaborative avec Yjs** : deux animateurs modifient le même quiz en même temps, chacun voit les changements de l'autre en direct (`yjs` + `y-websocket`).
* **Nouveaux types de questions** : vrai ou faux, réponse numérique la plus proche, image.
* **Mode équipes** : les joueurs choisissent une couleur, le classement additionne les scores par équipe.
* **Statistiques** : agrégation MongoDB du taux de réussite par question et par quiz.
* **Reprise de session** (J6) : un joueur qui recharge la page retrouve sa place et son score.
* **Intégration continue** : GitHub Actions qui lance le linter, la compilation et les tests sur chaque pull request.
* **Déploiement** : image Docker du back et du front, mise en ligne sur un hébergeur.

## Variantes du sujet

Si un groupe préfère un autre thème, ces sujets réutilisent exactement la même architecture (CRUD + compte + salon temps réel + historique) :

| Sujet | Back-office | Front-office temps réel |
| --- | --- | --- |
| Sondages en direct | Créer des sondages | Voter, résultats qui s'animent |
| Estimation agile | Créer des projets et des user stories | Chacun vote sa carte, révélation simultanée |
| Rétrospective d'équipe | Créer des modèles de rétro | Post-its partagés, votes, regroupement |
