# Formation TypeScript et Node.js

Quatre jours pour passer de TypeScript côté navigateur à une application complète, front et back, construite en équipe avec Git et une IA de code. Le fil rouge est un projet ludique, décrit dans [projet.md](projet.md) : **Quiz Arène**, un jeu de quiz multijoueur en temps réel.

## Contexte

* Durée : 4 jours consécutifs, environ 28 heures (9 h 00 – 12 h 30, 13 h 30 – 17 h 00)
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
6. ajouter du temps réel avec WebSocket ;
7. travailler à plusieurs sur un même dépôt : branches, pull requests, revue de code, résolution de conflits ;
8. encadrer une IA de code avec un fichier `AGENTS.md` et relire ce qu'elle produit.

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
| 9 h 00 | Objectifs, déroulé, règles du jeu. Démonstration d'une partie de Quiz Arène jouée par toute la salle | Démo |
| 9 h 45 | Constitution des groupes, lecture du [sujet](projet.md), découpage en tickets | Atelier |
| 10 h 30 | Monorepo : un seul dépôt GitHub avec `front/`, `back/`, `shared/` et les workspaces npm. Branches protégées, pull requests, convention de commits | Démo puis groupes |
| 11 h 30 | Écrire le premier `AGENTS.md` du groupe, configurer l'IA dans l'IDE | Groupes |
| 12 h 00 | Premier conflit Git volontaire, résolu ensemble | Exercice |

**Après-midi : TypeScript**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 13 h 30 | Pourquoi TypeScript : erreurs détectées avant l'exécution, autocomplétion, documentation vivante | Cours |
| 13 h 50 | Environnement : `tsconfig.json` strict, compilation à la sauvegarde (`tsc --watch`), ESLint et Prettier (ou Biome) dans IntelliJ IDEA et VS Code | Démo puis tous |
| 14 h 30 | Les bases : types primitifs, inférence, `interface` et `type`, unions et unions discriminées, `unknown` contre `any`, rétrécissement de type | Mains libres |
| 15 h 15 | Collections : `map`, `filter`, `reduce`, `Record`, `Map`, génériques, types utilitaires (`Partial`, `Pick`, `Omit`) | Exercices |
| 15 h 45 | Projet : écrire les types partagés dans `shared/` (quiz, question, partie, messages temps réel) | Groupes |
| 16 h 00 | Projet : interfaces du front-office et du back-office, branchées sur une API simulée (mock) qui respecte les types partagés | Groupes |

> **Fin de journée :** le dépôt compile sans erreur, le linter passe, le front affiche des quiz fictifs.

### Jour 2 — Node.js, API REST et bases de données

**Matin : du client au serveur**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 9 h 00 | Rappel client / serveur : requête, réponse, en-têtes, statuts, JSON | Cours interactif |
| 9 h 20 | Node.js : boucle d'événements, modules ES, npm, `node --watch`, exécution directe des fichiers `.ts` | Démo |
| 9 h 50 | REST : ressources, méthodes HTTP, idempotence, codes de statut. Premier serveur Express 5 en TypeScript | Codage en direct |
| 10 h 30 | Docker : installation, `docker compose up` avec PostgreSQL et MongoDB (fichier fourni), volumes, données de test | Tous |
| 11 h 15 | Projet : route `GET /api/quizzes` reliée à PostgreSQL avec des requêtes paramétrées | Groupes |
| 12 h 00 | Front : remplacer le mock par la vraie route. Bonnes pratiques : client HTTP typé, gestion du chargement et des erreurs, CORS | Groupes |

**Après-midi : CRUD complet**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 13 h 30 | Routes `POST` et `DELETE`, validation des entrées avec Zod, middleware d'erreurs | Démo |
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
| 11 h 15 | Sécurité express : `helmet`, limitation de débit, secrets dans `.env`, `npm audit`. Petit jeu « trouve la faille » sur un code fourni | Atelier |

**Après-midi : jouer ensemble**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 13 h 30 | HTTP contre WebSocket : quand le serveur doit parler en premier. Protocole de messages typé par une union discriminée | Cours |
| 14 h 00 | Démonstration : serveur `ws` relié à Express, salon de partie, diffusion à tous les joueurs | Codage en direct |
| 14 h 30 | Projet : rejoindre une partie avec un code, lancer une question, recevoir les réponses, classement en direct | Groupes |
| 16 h 00 | MongoDB : enregistrer l'historique de chaque partie (document par partie). Pourquoi un document plutôt que des tables ici | Groupes |
| 16 h 30 | Test à plusieurs : chaque groupe ouvre sa partie, les autres la rejoignent depuis leur téléphone | Jeu |

> **Fin de journée :** une partie complète se joue de bout en bout à plusieurs.

### Jour 4 — Qualité, finitions et tournoi

**Matin : fiabiliser**

| Horaire | Contenu | Format |
| --- | --- | --- |
| 9 h 00 | Tests : `node:test` sur les routes de l'API, un test du calcul des scores | Démo puis groupes |
| 9 h 45 | Recette croisée : chaque groupe teste l'application d'un autre groupe et ouvre des issues GitHub (bug bounty à points) | Jeu |
| 10 h 30 | Corrections, finitions, bonus au choix (voir [projet.md](projet.md#bonus)) : édition collaborative avec Yjs, statistiques, déploiement | Groupes |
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

- [ ] Créer une organisation GitHub de la promotion, avec un dépôt modèle `quiz-arene` (structure du monorepo, `docker-compose.yml`, `db/init.sql`)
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
| `shared/`, `back/`, `front/` | Solution de référence complète de Quiz Arène |
| [AGENTS.md](AGENTS.md) | Consignes pour l'IA de code, exemple à montrer le jour 1 |

## Solution de référence

Le dépôt contient une version complète et testée de Quiz Arène. Elle sert à la démonstration du premier matin et de corrigé, ou de base pour préparer le code de chaque séquence.

**Lancer l'application** (Node.js 24 ou plus, Docker Desktop démarré)

```bash
npm install
docker compose up -d
npm run dev
```

* Back-office : http://localhost:5173/admin.html, avec le compte de démo `animateur@exemple.fr` / `motdepasse`
* Joueurs : http://localhost:5173, ou depuis un téléphone sur le même Wi-Fi, avec l'adresse « Network » qu'affiche Vite
* Adminer (exploration de PostgreSQL) : http://localhost:8080

Si un port est déjà pris sur le poste (un MongoDB ou un PostgreSQL installé en local, par exemple), lancez Docker sur un autre port et indiquez-le au back dans `back/.env` (modèle : `back/.env.example`) :

```bash
MONGO_PORT=27018 docker compose up -d
```

**Autres commandes**

| Commande | Effet |
| --- | --- |
| `npm test` | Tests du back (`node:test`) : score, règles de partie, API et partie complète en WebSocket. Les tests d'API sont ignorés si PostgreSQL n'est pas lancé |
| `npm run typecheck` | Vérification des types de `shared`, `back` et `front` |
| `npm run lint` / `npm run format` | Linter et formateur (Biome) |
| `npm run build` puis `NODE_ENV=production npm start` | Le back sert aussi le front compilé, sur http://localhost:3000 |

**Choix techniques à commenter avec les apprenants**

* Le back exécute directement les fichiers `.ts` : Node.js retire les types, sans étape de compilation. `tsc --noEmit` vérifie les types à part.
* `shared/` ne contient que des types, importés avec `import type` : ils disparaissent à l'exécution, mais le compilateur vérifie le front et le back contre le même contrat.
* Les schémas Zod sont reliés aux types partagés par `satisfies z.ZodType<…>`.
* La classe `Game` ne connaît ni WebSocket ni base de données : on la teste avec une horloge simulée, sans réseau et sans attendre.
* Le front crée le DOM avec une petite fonction `h()`, sans `innerHTML` : un pseudo comme `<b>Zoé</b>` s'affiche tel quel.
* Les mots de passe sont hachés avec `scrypt` de `node:crypto` : aucune dépendance native à compiler sur les postes Windows.

## Ressources

| Ressource | Contenu |
| --- | --- |
| [Manuel TypeScript](https://www.typescriptlang.org/docs/handbook/intro.html) | Référence du langage |
| [Documentation Node.js](https://nodejs.org/api/) | Modules natifs |
| [Express](https://expressjs.com) | Guide et référence |
| [MDN : HTTP](https://developer.mozilla.org/fr/docs/Web/HTTP) | Méthodes, statuts, en-têtes |
| [MDN : WebSocket](https://developer.mozilla.org/fr/docs/Web/API/WebSocket) | API côté navigateur |
| [AGENTS.md](https://agents.md) | Format de configuration des IA de code |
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
