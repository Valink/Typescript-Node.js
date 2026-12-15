// Exemple de comparaison : un mini-chat en WebSocket « natif » (bibliothèque ws côté serveur,
// API WebSocket du navigateur côté client). Le projet utilise Socket.IO ; voir README.md à côté.
// Lancer depuis la racine du dépôt : node examples/websocket-natif/server.ts  puis ouvrir http://localhost:4000
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';

const server = createServer(async (_req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.end(await readFile(new URL('index.html', import.meta.url)));
});

const wss = new WebSocketServer({ server });

wss.on('connection', (socket) => {
  socket.on('message', (raw) => {
    // Pas d'événements nommés ni de rooms : on reçoit du texte brut et on le rediffuse nous-mêmes à chacun.
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(raw.toString());
    }
  });
});

server.listen(4000, () => console.log('Chat WebSocket natif sur http://localhost:4000'));
