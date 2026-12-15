# Formation TypeScript et Node.js

Quatre jours pour passer de TypeScript côté navigateur à une application complète, front et back, construite en équipe avec Git et une IA de code. Le fil rouge est un projet ludique, décrit dans [projet.md](projet.md) : **Quiz Arena**, un jeu de quiz multijoueur en temps réel.

## Contexte

* Durée : 4 jours consécutifs, environ 28 heures (8h30 – 12h00, 13h00 – 16h30)
* Public : 23 apprenants en [Bachelor Concepteur développeur d'applications (Bac + 3)](https://www.cesi.fr/formation/bachelor-concepteur-trice-developpeur-se-informatique-en-alternance-2498868/)
* Prérequis : bases de JavaScript, HTML / CSS, Git en ligne de commande, notions de SQL
* Support de cours Node.js détaillé : [../cours.md](../cours.md)

## Objectifs pédagogiques

À la fin des quatre jours, chaque apprenant sait :

1. configurer un projet TypeScript strict, avec linter, formateur et compilation à la sauvegarde ;
2. typer un modèle de données et le partager entre le front et le back ;
3. écrire une API REST avec Node.js et Express 5, en respectant les méthodes et codes HTTP ;
4. lancer PostgreSQL et MongoDB avec Docker, et choisir la bonne base selon la donnée ;
5. sécuriser une API avec une authentification par JWT ;
6. ajouter du temps réel avec Socket.IO, et savoir le comparer au WebSocket natif ;
7. travailler à plusieurs sur un même dépôt : branches, pull requests, revue de code, résolution de conflits ;
8. encadrer une IA de code avec un fichier `AGENTS.md` et relire ce qu'elle produit ;
9. organiser un projet en architecture hexagonale (domaine, ports, adaptateurs).

## Principes d'animation

Le cours alterne des séquences courtes, toujours dans le même ordre :

| Temps | Format | Durée type |
| --- | --- | --- |
| Montrer | Démonstration ou codage en direct par le formateur | 15 – 20 min |
| Essayer | Exercice guidé en binôme, sur une branche à part | 20 – 30 min |
| Construire | Application immédiate au projet de groupe | 45 – 90 min |
| Partager | Un groupe montre sa solution ou son bug du moment | 5 – 10 min |

**Rituels quotidiens**

* **Stand-up de 9 h 00** (10 min par groupe, en parallèle) : hier, aujourd'hui, ce qui bloque. Le tableau du projet (GitHub Projects) est mis à jour.
* **Quiz d'échauffement** (10 min) : cinq questions sur la veille. Dès le jour 3, le quiz est joué *sur l'application d'un groupe*.
* **Rétrospective de 16 h 45** (15 min) : une chose apprise, une chose à améliorer, un point à revoir le lendemain.

**Organisation des équipes**

* 6 groupes : 5 groupes de 4 et 1 groupe de 3, formés le premier matin en mélangeant les profils.
* Un même sujet pour tous, ce qui permet de comparer les choix, de s'entraider et de jouer aux quiz des autres groupes à la fin.
* Les rôles tournent chaque demi-journée : *pilote Git* (fusionne les pull requests), *gardien du contrat* (types partagés et API), *testeur*, *référent IA*.

**Règles d'usage de l'IA**

* L'IA est autorisée et encouragée, mais chaque ligne fusionnée doit pouvoir être expliquée par son auteur.
* Chaque groupe maintient un fichier `AGENTS.md` (conventions, commandes, architecture) que l'IA lit avant de coder.
* Une pull request écrite avec l'IA le signale dans sa description, et un humain la relit.
* Certaines séquences « mains libres » se font sans IA, pour ancrer les bases (typage, premières routes).

## Planning

### Jour 1 — TypeScript et mise en place du projet

**Matin : lancement et outillage**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 9 h 00 | Objectifs, déroulé, règles du jeu. Démonstration d'une partie de Quiz Arena jouée par toute la salle | Démo |
| 9 h 45 | Constitution des groupes, lecture du [sujet](projet.md), découpage en tickets | Atelier |
| 10 h 30 | Monorepo : un seul dépôt GitHub avec `front/`, `back/`, `shared/` et les workspaces npm. Branches protégées, pull requests, convention de commits | Démo puis groupes |
| 11 h 30 | Écrire le premier `AGENTS.md` du groupe, configurer l'IA dans l'IDE | Groupes |
| 12 h 00 | Premier conflit Git volontaire, résolu ensemble | Exercice |

**Après-midi : TypeScript**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 13 h 30 | Pourquoi TypeScript : erreurs détectées avant l'exécution, autocomplétion, documentation vivante | Cours |
| 13 h 50 | Environnement : `tsconfig.json` strict, compilation à la sauvegarde (`tsc --watch`), ESLint et Prettier dans IntelliJ IDEA et VS Code | Démo puis tous |
| 14 h 30 | Les bases : types primitifs, inférence, `interface` et `type`, unions et unions discriminées, `unknown` contre `any`, rétrécissement de type | Mains libres |
| 15 h 15 | Collections : `map`, `filter`, `reduce`, `Record`, `Map`, génériques, types utilitaires (`Partial`, `Pick`, `Omit`) | Exercices |
| 15 h 45 | Projet : écrire les types partagés dans `shared/` (quiz, question, partie, messages temps réel) | Groupes |
| 16 h 00 | Svelte et Tailwind en 20 minutes, puis projet : écrans joueur et animateur, branchés sur un faux adaptateur de l'API qui respecte les types partagés | Démo puis groupes |

> **Fin de journée :** le dépôt compile sans erreur, le linter passe, le front affiche des quiz fictifs.

### Jour 2 — Node.js, API REST et bases de données

**Matin : du client au serveur**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 9 h 00 | Rappel client / serveur : requête, réponse, en-têtes, statuts, JSON | Cours interactif |
| 9 h 20 | Node.js : boucle d'événements, modules ES, npm, `node --watch`, exécution directe des fichiers `.ts` | Démo |
| 9 h 50 | REST : ressources, méthodes HTTP, idempotence, codes de statut. Premier serveur Express 5 en TypeScript, `Router`. Tester l'API à la main avec Bruno et REST Client | Codage en direct |
| 10 h 15 | Architecture hexagonale : domaine, ports, adaptateurs, racine de composition. Fonctions ou classes ? | Cours |
| 10 h 30 | Docker : installation, `docker compose up` avec PostgreSQL et MongoDB (fichier fourni), volumes, données de test | Tous |
| 11 h 15 | Projet : route `GET /api/quizzes` reliée à PostgreSQL avec des requêtes paramétrées | Groupes |
| 12 h 00 | Front : remplacer le mock par la vraie route. Bonnes pratiques : client HTTP typé, gestion du chargement et des erreurs, CORS | Groupes |

**Après-midi : CRUD complet**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 13 h 30 | Routes `POST` et `DELETE`, validation des entrées avec Zod, documentation Swagger déduite des schémas, middleware d'erreurs | Démo |
| 14 h 00 | Projet : création et suppression de quiz, câblage dans le back-office | Groupes |
| 15 h 15 | `PUT` contre `PATCH` : remplacer ou modifier. Exemple sur les questions d'un quiz | Cours court |
| 15 h 30 | Projet : édition des quiz et des questions, de l'API jusqu'à l'interface | Groupes |
| 16 h 30 | Revue de code croisée : chaque groupe relit une pull request d'un autre groupe | Atelier |

> **Fin de journée :** le back-office crée, liste, modifie et supprime des quiz stockés dans PostgreSQL.

### Jour 3 — Authentification et temps réel

**Matin : sécuriser**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 9 h 00 | Quiz d'échauffement joué sur l'application d'un groupe volontaire | Jeu |
| 9 h 15 | Authentification : sessions contre JWT, hachage des mots de passe (scrypt, intégré à Node.js), durée de vie d'un jeton | Cours |
| 9 h 45 | Démonstration : `POST /api/auth/register`, `POST /api/auth/login`, middleware `requireAuth` | Codage en direct |
| 10 h 15 | Projet : protéger le back-office ; chaque animateur ne voit et ne modifie que ses quiz (403 sinon) | Groupes |
| 11 h 15 | Sécurité : secrets dans `.env`, `npm audit`, en-têtes (`helmet`) et limitation de débit en bonus. Petit jeu « trouve la faille » sur un code fourni | Atelier |

**Après-midi : jouer ensemble**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 13 h 30 | HTTP contre temps réel : quand le serveur doit parler en premier. WebSocket natif contre Socket.IO ([exemple comparatif](examples/websocket-natif/README.md)) | Cours |
| 14 h 00 | Démonstration : Socket.IO relié à Express, une room par partie, accusés de réception, événements typés | Codage en direct |
| 14 h 30 | Projet : rejoindre une partie avec un code, lancer une question, recevoir les réponses, classement en direct | Groupes |
| 16 h 00 | Historique des parties : un adaptateur MongoDB ou un adaptateur fichier plat derrière le même port. Quel stockage pour quelle donnée ? | Groupes |
| 16 h 30 | Test à plusieurs : chaque groupe ouvre sa partie, les autres la rejoignent depuis leur téléphone | Jeu |

> **Fin de journée :** une partie complète se joue de bout en bout à plusieurs.

### Jour 4 — Qualité, finitions et tournoi

**Matin : fiabiliser**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 9 h 00 | Tests : `node:test` sur le domaine (règles d'une partie), sans base ni réseau grâce à l'architecture | Démo puis groupes |
| 9 h 45 | Recette croisée : chaque groupe teste l'application d'un autre groupe et ouvre des issues GitHub (bug bounty à points) | Jeu |
| 10 h 30 | Corrections, finitions, bonus au choix (voir [projet.md](projet.md#bonus)) : minuteur, statistiques, édition collaborative avec Yjs, déploiement | Groupes |
| 12 h 00 | Gel du code : étiquette `v1.0` sur `main` | Groupes |

**Après-midi : démonstrations**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 13 h 30 | Démonstrations : 10 min par groupe (5 min de démo, 3 min d'architecture, 2 min de questions) | Oral |
| 14 h 45 | Grand tournoi : chaque groupe fait jouer la salle sur son application, avec un quiz sur le contenu du cours | Jeu |
| 16 h 00 | Retour sur la semaine : ce qui reste à apprendre, ressources, regard critique sur l'usage de l'IA | Discussion |
| 16 h 30 | Évaluation individuelle et questionnaire de satisfaction | Écrit |

## Évaluation

| Élément | Poids | Détail |
| --- | --- | --- |
| Projet de groupe | 50 % | Grille dans [projet.md](projet.md#grille-dévaluation) |
| Démonstration orale | 20 % | Clarté, démo fonctionnelle, justification des choix |
| Contribution individuelle | 20 % | Commits, pull requests, revues, capacité à expliquer son code |
| Quiz individuel final | 10 % | Questions sur TypeScript, HTTP, Node.js et sécurité |

## Préparation du formateur

**Avant la formation**

- [ ] Créer une organisation GitHub de la promotion, avec un dépôt modèle `quiz-arena` (structure du monorepo, `docker-compose.yml`, `db/init.sql`)
- [ ] Vérifier l'accès à Docker Desktop sur les postes (droits administrateur, virtualisation activée)
- [ ] Préparer le code de démonstration de chaque séquence, une branche par étape
- [ ] Préparer le code « trouve la faille » du jour 3
- [ ] Prévoir un réseau Wi-Fi où les téléphones joignent les postes des apprenants, ou un tunnel (par exemple `cloudflared`) pour les parties en direct

**Fichiers fournis dans ce dépôt**

| Fichier | Rôle |
| --- | --- |
| [projet.md](projet.md) | Sujet du projet, jalons, contrat d'API, grille d'évaluation |
| [docker-compose.yml](docker-compose.yml) | PostgreSQL, MongoDB et une interface d'administration (Adminer) |
| [db/init.sql](db/init.sql) | Schéma PostgreSQL et données de test |
| `shared/`, `back/`, `front/` | Solution de référence complète de Quiz Arena |
| [AGENTS.md](AGENTS.md) | Consignes pour l'IA de code, exemple à montrer le jour 1 |
| [examples/websocket-natif](examples/websocket-natif/README.md) | Le même principe en WebSocket natif, pour comparer avec Socket.IO |

## Solution de référence

Le dépôt contient une version volontairement minimale (une tranche verticale) et testée de Quiz Arena. Elle sert à la démonstration du premier matin et de corrigé, ou de base pour préparer le code de chaque séquence.

**Lancer l'application** (Node.js 24 ou plus, Docker Desktop démarré)

```bash
npm install
docker compose up -d
npm run dev
```

* Back-office : http://localhost:5173/#/admin, avec le compte de démo `animateur@exemple.fr` / `motdepasse`
* Documentation de l'API (Swagger) : http://localhost:3000/api/docs
* Joueurs : http://localhost:5173, ou depuis un téléphone sur le même Wi-Fi, avec l'adresse « Network » qu'affiche Vite
* Adminer (exploration de PostgreSQL) : http://localhost:8080, avec Système `PostgreSQL`, Serveur `postgres` (le nom du service Docker, pas `localhost` : Adminer tourne lui-même dans Docker), Utilisateur et Mot de passe `quiz`, Base `quiz_arena`
* MongoDB Compass : nouvelle connexion avec l'URI `mongodb://localhost:27017/quiz_arena` (ou le port choisi dans `MONGO_PORT`), base `quiz_arena`, collection `results`

Si un port est déjà pris sur le poste (un MongoDB ou un PostgreSQL installé en local, par exemple), lancez Docker sur un autre port et indiquez-le au back dans `back/.env` (modèle : `back/.env.example`) :

```bash
MONGO_PORT=27018 docker compose up -d
```

Pour ne pas avoir à le retaper, écrivez `MONGO_PORT=27018` dans un fichier `.env` à la racine du dépôt (ignoré par Git) : `docker compose` le lit automatiquement.

**Autres commandes**

| Commande | Effet |
| --- | --- |
| `npm test` | Tests du domaine (`node:test`) : règles d'une partie |
| `npm run typecheck` | `tsc` sur `shared` et `back`, `svelte-check` sur `front` |
| `npm run lint` / `npm run format` | ESLint / Prettier |
| `npx @usebruno/cli run --env local` (dans `api-tests/bruno`) | Rejoue toute la collection Bruno en ligne de commande |

**Tester l'API à la main** (serveur lancé) : deux outils, la même séquence de 15 requêtes, de la connexion aux erreurs 400, 401 et 403.

* [Bruno](https://www.usebruno.com) : ouvrez le dossier `api-tests/bruno` (« Open Collection »), choisissez l'environnement `local`, puis lancez les requêtes une à une ou toute la collection. Les requêtes sont des fichiers texte `.bru`, versionnés avec le code.
* [REST Client](https://marketplace.visualstudio.com/items?itemName=humao.rest-client) pour VS Code : ouvrez `api-tests/quiz-arena.http` et cliquez sur « Send Request » au-dessus de chaque requête, dans l'ordre.

Pour garder l'historique dans un fichier plutôt que dans MongoDB : `STORAGE=file` dans `back/.env` (fichier `back/data/results.jsonl`).

**Choix techniques à commenter avec les apprenants**

* Le back exécute directement les fichiers `.ts` : Node.js retire les types, sans étape de compilation. `tsc --noEmit` vérifie les types à part.
* `shared/` ne contient que des types, importés avec `import type` : ils disparaissent à l'exécution, mais le compilateur vérifie le front et le back contre le même contrat.
* Les schémas Zod sont reliés aux types partagés par `satisfies z.ZodType<…>`.
* Architecture hexagonale : `domain/` et `application/` n'importent aucune technologie ; `main.ts` choisit les adaptateurs. Le front suit le même principe (`ports.ts`, `adapters/`, `composition.ts`).
* Les schémas Zod valident les entrées et produisent la documentation Swagger.
* La classe `Game` ne connaît ni Socket.IO ni base de données : on la teste sans réseau.
* Svelte échappe le texte affiché : un pseudo comme `<b>Zoé</b>` s'affiche tel quel.
* TypeScript 6 et non 7 : typescript-eslint et svelte-check ne gèrent pas encore TypeScript 7.
* Les réponses aux questions « pourquoi PostgreSQL, MongoDB, fichiers ? », « fonctions ou classes ? », « c'est quoi un Router ? » sont dans [projet.md](projet.md#choix-techniques--les-questions-à-se-poser).
* Les mots de passe sont hachés avec `scrypt` de `node:crypto` : aucune dépendance native à compiler sur les postes Windows.

## Ressources

| Ressource | Contenu |
| --- | --- |
| [Manuel TypeScript](https://www.typescriptlang.org/docs/handbook/intro.html) | Référence du langage |
| [Documentation Node.js](https://nodejs.org/api/) | Modules natifs |
| [Express](https://expressjs.com) | Guide et référence |
| [MDN : HTTP](https://developer.mozilla.org/fr/docs/Web/HTTP) | Méthodes, statuts, en-têtes |
| [MDN : WebSocket](https://developer.mozilla.org/fr/docs/Web/API/WebSocket) | API côté navigateur |
| [Socket.IO](https://socket.io/docs/v4/) | Rooms, accusés de réception, typage |
| [Svelte](https://svelte.dev/docs) et [Tailwind CSS](https://tailwindcss.com/docs) | Front |
| [Zod](https://zod.dev) | Validation et JSON Schema |
| [AGENTS.md](https://agents.md) | Format de configuration des IA de code |
| [Bruno](https://docs.usebruno.com) et [REST Client](https://github.com/Huachao/vscode-restclient) | Tests manuels d'API |
| [Yjs](https://docs.yjs.dev) | Édition collaborative (bonus) |

## Vocabulaire

| Terme | Sens |
| --- | --- |
| Front-end (front) | Ce qui s'exécute dans le navigateur |
| Back-end (back) | Ce qui s'exécute sur le serveur : API, accès aux données |
| Front-office | Partie publique de l'application, ici l'écran du joueur |
| Back-office | Partie d'administration, ici l'espace où l'animateur crée ses quiz |
| Monorepo | Un seul dépôt Git qui contient plusieurs projets (front, back, types partagés) |
| Contrat d'API | La liste des routes, de leurs entrées et de leurs réponses, sur laquelle front et back s'accordent |
| Architecture hexagonale | Le cœur (domaine, cas d'utilisation) décrit ses besoins par des interfaces (ports) ; les technologies s'y branchent par des adaptateurs |
