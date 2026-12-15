# WebSocket natif ou Socket.IO ?

Quiz Arena utilise **Socket.IO**. Ce dossier montre la même idée (diffuser un message à tous) avec le **WebSocket natif**, pour comparer.

```bash
node examples/websocket-natif/server.ts
```

Puis ouvrez http://localhost:4000 dans deux onglets.

| | WebSocket natif (`ws` + API du navigateur) | Socket.IO |
| --- | --- | --- |
| Standard | Oui, protocole du web | Non : protocole propre, client et serveur Socket.IO obligatoires |
| Client | Rien à installer | Bibliothèque `socket.io-client` |
| Messages | Texte ou binaire brut : on invente son format (souvent JSON + champ `type`) | Événements nommés : `socket.emit('answer', 2)` |
| Groupes | À coder : une `Map` de parties et une boucle d'envoi | `socket.join(code)` puis `io.to(code).emit(…)` |
| Réponse à un message | À coder : un identifiant de requête | Accusé de réception : `emit('join', data, (réponse) => …)` |
| Reconnexion | À coder | Automatique |
| Réseau filtrant | Bloqué si le proxy refuse WebSocket | Repli automatique en HTTP long polling |
| Typage TypeScript | Union discriminée à écrire et à vérifier | Interfaces d'événements `Server<ClientToServer, ServerToClient>` |

**Pourquoi Socket.IO pour Quiz Arena.** Une partie est un groupe de joueurs (une room), le joueur a besoin d'une réponse à son action (pseudo pris, déjà répondu : un accusé de réception), les téléphones perdent souvent la connexion, et le réseau d'une école peut filtrer WebSocket. Socket.IO règle ces quatre points sans code, ce qui laisse les apprenants se concentrer sur les règles du jeu.

**Quand préférer le WebSocket natif.** Pour un client qui n'est pas un navigateur ou qui ne peut pas embarquer Socket.IO (objet connecté, autre langage), pour une API publique qui doit suivre un standard, ou pour un flux simple à sens unique.
