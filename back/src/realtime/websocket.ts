// Serveur WebSocket sur /ws : traduit les messages reçus en appels à la classe Game.
import type { Server } from 'node:http';
import type { ClientMessage, ServerMessage } from '@quiz-arene/shared';
import { WebSocket, WebSocketServer } from 'ws';
import { type Connection, type Game, GameError } from '../game/game.ts';
import { findGame } from '../game/registry.ts';
import { HttpError } from '../http-error.ts';
import { verifyToken } from '../jwt.ts';
import { clientMessage } from '../validation.ts';

type Session = { game: Game; role: 'host' } | { game: Game; role: 'player'; nickname: string };

const HEARTBEAT_MS = 30_000;

export function attachRealtime(server: Server): WebSocketServer {
  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4 * 1024 });
  const alive = new WeakMap<WebSocket, boolean>();

  wss.on('connection', (socket) => {
    alive.set(socket, true);
    socket.on('pong', () => alive.set(socket, true));

    let session: Session | null = null;
    const connection: Connection = {
      send(message: ServerMessage) {
        if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
      },
    };

    async function handle(message: ClientMessage): Promise<void> {
      switch (message.type) {
        case 'join': {
          if (session) throw new GameError('Vous êtes déjà dans une partie');
          const game = findGame(message.code);
          if (!game) throw new GameError('Partie introuvable, vérifiez le code');
          const nickname = game.join(message.nickname, connection);
          session = { game, role: 'player', nickname };
          break;
        }
        case 'host:open': {
          const userId = await verifyToken(message.token);
          const game = findGame(message.code);
          if (!game) throw new GameError('Partie introuvable');
          if (game.hostId !== userId) throw new GameError("Cette partie n'est pas la vôtre");
          session = { game, role: 'host' };
          game.attachHost(connection);
          break;
        }
        case 'host:next':
          if (session?.role !== 'host') throw new GameError("Seul l'animateur peut avancer");
          session.game.next();
          break;
        case 'answer':
          if (session?.role !== 'player') throw new GameError("Rejoignez d'abord une partie");
          session.game.answer(session.nickname, message.questionId, message.choiceId);
          break;
      }
    }

    socket.on('message', async (raw) => {
      let message: ClientMessage;
      try {
        message = clientMessage.parse(JSON.parse(raw.toString()));
      } catch {
        connection.send({ type: 'error', message: 'Message invalide' });
        return;
      }
      try {
        await handle(message);
      } catch (error) {
        if (error instanceof GameError || error instanceof HttpError) {
          connection.send({ type: 'error', message: error.message });
        } else {
          console.error(error);
          connection.send({ type: 'error', message: 'Erreur interne' });
        }
      }
    });

    socket.on('close', () => {
      if (session?.role === 'player') session.game.leave(session.nickname);
      if (session?.role === 'host') session.game.detachHost(connection);
    });
  });

  // Ping régulier : une connexion qui ne répond plus (téléphone en veille, Wi-Fi coupé) est fermée.
  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (!alive.get(socket)) {
        socket.terminate();
        continue;
      }
      alive.set(socket, false);
      socket.ping();
    }
  }, HEARTBEAT_MS);
  heartbeat.unref();
  wss.on('close', () => clearInterval(heartbeat));

  return wss;
}
