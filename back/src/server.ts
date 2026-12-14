import { createServer } from 'node:http';
import { app } from './app.ts';
import { config } from './config.ts';
import { ensureIndexes, mongo } from './db/mongo.ts';
import { pool } from './db/pg.ts';
import { attachRealtime } from './realtime/websocket.ts';

const server = createServer(app);
const wss = attachRealtime(server);

server.listen(config.port, () => {
  console.log(`API et WebSocket sur http://localhost:${config.port}`);
});

ensureIndexes().catch((error: unknown) => {
  console.warn('MongoDB indisponible : l’historique des parties ne sera pas enregistré.', String(error));
});

// Arrêt propre : on cesse d'accepter des connexions, puis on ferme les bases.
function shutdown(signal: string): void {
  console.log(`${signal} reçu, arrêt du serveur…`);
  for (const client of wss.clients) client.close(1001, 'Serveur arrêté');
  server.close(async () => {
    await Promise.allSettled([pool.end(), mongo.close()]);
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 5000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
