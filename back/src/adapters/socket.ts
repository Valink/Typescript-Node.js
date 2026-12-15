// Adaptateur temps réel (Socket.IO) : une « room » par partie, nommée par son code.
// Chaque événement reçu est validé avec Zod, appelle le domaine, puis on diffuse le nouvel état à la room.
import type { Server as HttpServer } from 'node:http';
import type { Ack, ClientToServerEvents, ServerToClientEvents } from '@quiz-arena/shared';
import { Server } from 'socket.io';
import { z } from 'zod';
import type { AuthService } from '../application/auth.ts';
import type { GameService } from '../application/games.ts';
import { AppError } from '../domain/errors.ts';
import type { Game } from '../domain/game.ts';
import { parse } from './http/validation.ts';

/** Ce que le serveur retient de chaque connexion. */
interface SocketData {
  code: string;
  nickname: string;
  isHost: boolean;
}

const joinSchema = z.object({ code: z.string().trim().length(6), nickname: z.string().trim().min(1).max(20) });
const hostSchema = z.object({ code: z.string().trim().length(6), token: z.string() });
const choiceSchema = z.int().min(0);

export function attachSocketServer(httpServer: HttpServer, auth: AuthService, games: GameService) {
  const io = new Server<ClientToServerEvents, ServerToClientEvents, Record<string, never>, SocketData>(httpServer);

  /** Exécute `action` et répond par l'accusé de réception : { ok: true } ou le message d'erreur. */
  async function handle(ack: (res: Ack) => void, action: () => void | Promise<void>) {
    try {
      await action();
      ack({ ok: true });
    } catch (error) {
      ack({ ok: false, error: error instanceof AppError ? error.message : 'Erreur interne' });
      if (!(error instanceof AppError)) console.error(error);
    }
  }

  /** Diffuse l'état courant de la partie à tous les sockets de sa room. */
  async function broadcast(game: Game) {
    const room = io.to(game.code);
    if (game.status === 'question') room.emit('question', game.publicQuestion());
    if (game.status === 'reveal')
      room.emit('reveal', { answer: game.correctAnswer(), leaderboard: game.leaderboard() });
    if (game.status === 'ended') {
      room.emit('end', game.leaderboard());
      await games.finish(game);
    }
  }

  io.on('connection', (socket) => {
    socket.on('join', (data, ack) =>
      handle(ack, () => {
        const { code, nickname } = parse(joinSchema, data);
        const game = games.find(code);
        game.join(nickname);
        socket.data = { code: game.code, nickname, isHost: false };
        socket.join(game.code);
        io.to(game.code).emit('players', game.players());
      }),
    );

    socket.on('host', (data, ack) =>
      handle(ack, async () => {
        const { code, token } = parse(hostSchema, data);
        const game = games.find(code);
        if (game.hostId !== (await auth.verify(token)))
          throw new AppError('forbidden', "Cette partie n'est pas la vôtre");
        socket.data = { code: game.code, nickname: '', isHost: true };
        socket.join(game.code);
        socket.emit('players', game.players());
      }),
    );

    socket.on('next', (ack) =>
      handle(ack, async () => {
        if (!socket.data.isHost) throw new AppError('forbidden', "Seul l'animateur peut avancer");
        const game = games.find(socket.data.code);
        game.next();
        await broadcast(game);
      }),
    );

    socket.on('answer', (choice, ack) =>
      handle(ack, () => {
        if (!socket.data.nickname) throw new AppError('invalid', "Rejoignez d'abord une partie");
        games.find(socket.data.code).answer(socket.data.nickname, parse(choiceSchema, choice));
      }),
    );
  });
  return io;
}
