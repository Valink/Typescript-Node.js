// Tests de l'API et d'une partie complète en WebSocket, contre les vraies bases.
// Ils sont ignorés si PostgreSQL n'est pas lancé (docker compose up -d).
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import type { AuthResponse, GameHistoryItem, Quiz, ServerMessage } from '@quiz-arene/shared';
import { app } from '../src/app.ts';
import { games, mongo } from '../src/db/mongo.ts';
import { pool } from '../src/db/pg.ts';
import { attachRealtime } from '../src/realtime/websocket.ts';

const databaseReady = await pool.query('SELECT 1').then(
  () => true,
  () => false,
);

const question = (text: string) => ({
  text,
  timeLimitS: 20,
  choices: [
    { label: 'Oui', isCorrect: true },
    { label: 'Non', isCorrect: false },
  ],
});

describe('API', { skip: databaseReady ? false : 'PostgreSQL indisponible' }, () => {
  const server = createServer(app);
  attachRealtime(server);
  let base = '';

  async function call<T>(method: string, path: string, body?: unknown, token?: string) {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${base}${path}`, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const text = await res.text();
    return { status: res.status, body: (text ? JSON.parse(text) : null) as T };
  }

  async function register(): Promise<AuthResponse> {
    const email = `test-${crypto.randomUUID()}@exemple.fr`;
    const res = await call<AuthResponse>('POST', '/api/auth/register', {
      email,
      password: 'motdepasse',
      displayName: 'Test',
    });
    assert.equal(res.status, 201);
    return res.body;
  }

  let owner: AuthResponse;
  let other: AuthResponse;

  before(async () => {
    server.listen(0);
    await once(server, 'listening');
    base = `http://localhost:${(server.address() as AddressInfo).port}`;
    owner = await register();
    other = await register();
  });

  after(async () => {
    await games.deleteMany({ hostId: { $in: [owner.user.id, other.user.id] } }).catch(() => {});
    await pool.query("DELETE FROM users WHERE email LIKE 'test-%@exemple.fr'");
    await Promise.allSettled([pool.end(), mongo.close()]);
    server.closeAllConnections();
    server.close();
  });

  test('connexion : bon et mauvais mot de passe', async () => {
    const ok = await call('POST', '/api/auth/login', { email: owner.user.email, password: 'motdepasse' });
    assert.equal(ok.status, 200);
    const ko = await call('POST', '/api/auth/login', { email: owner.user.email, password: 'mauvais-mdp' });
    assert.equal(ko.status, 401);
  });

  test('un e-mail ne sert qu’une fois', async () => {
    const res = await call('POST', '/api/auth/register', {
      email: owner.user.email,
      password: 'motdepasse',
      displayName: 'Doublon',
    });
    assert.equal(res.status, 409);
  });

  test('sans jeton : 401', async () => {
    assert.equal((await call('GET', '/api/quizzes')).status, 401);
  });

  test('cycle de vie d’un quiz', async () => {
    const created = await call<Quiz>('POST', '/api/quizzes', { title: 'Mon quiz' }, owner.token);
    assert.equal(created.status, 201);
    const id = created.body.id;

    const invalid = await call<{ error: string }>(
      'POST',
      `/api/quizzes/${id}/questions`,
      { text: 'Q', timeLimitS: 20, choices: [{ label: 'Seul', isCorrect: true }] },
      owner.token,
    );
    assert.equal(invalid.status, 400);
    assert.match(invalid.body.error, /^choices/);

    for (const text of ['Q1', 'Q2', 'Q3']) {
      assert.equal((await call('POST', `/api/quizzes/${id}/questions`, question(text), owner.token)).status, 201);
    }

    // Un autre animateur n'y a pas accès
    assert.equal((await call('GET', `/api/quizzes/${id}`, undefined, other.token)).status, 403);

    // Déplacer Q3 en première position
    const quiz = await call<Quiz>('GET', `/api/quizzes/${id}`, undefined, owner.token);
    const q3 = quiz.body.questions[2];
    assert.ok(q3);
    await call('PATCH', `/api/questions/${q3.id}`, { position: 1 }, owner.token);
    const reordered = await call<Quiz>('GET', `/api/quizzes/${id}`, undefined, owner.token);
    assert.deepEqual(
      reordered.body.questions.map((q) => [q.position, q.text]),
      [
        [1, 'Q3'],
        [2, 'Q1'],
        [3, 'Q2'],
      ],
    );

    // PATCH modifie, PUT remplace
    const patched = await call<Quiz>('PATCH', `/api/quizzes/${id}`, { title: 'Renommé' }, owner.token);
    assert.equal(patched.body.title, 'Renommé');
    const replaced = await call<Quiz>(
      'PUT',
      `/api/quizzes/${id}`,
      { title: 'Remplacé', description: '', questions: [question('Seule')] },
      owner.token,
    );
    assert.equal(replaced.body.questions.length, 1);

    assert.equal((await call('DELETE', `/api/quizzes/${id}`, undefined, owner.token)).status, 204);
    assert.equal((await call('GET', `/api/quizzes/${id}`, undefined, owner.token)).status, 404);
  });

  test('une partie complète en WebSocket', async () => {
    const quiz = await call<Quiz>(
      'PUT',
      `/api/quizzes/${(await call<Quiz>('POST', '/api/quizzes', { title: 'Partie' }, owner.token)).body.id}`,
      { title: 'Partie', description: '', questions: [question('Prêt ?')] },
      owner.token,
    );
    const game = await call<{ code: string }>('POST', '/api/games', { quizId: quiz.body.id }, owner.token);
    assert.equal(game.status, 201);
    const code = game.body.code;
    assert.equal((await call('GET', `/api/games/${code}`)).status, 200);

    const wsUrl = `${base.replace('http', 'ws')}/ws`;
    const connect = async () => {
      const socket = new WebSocket(wsUrl);
      const inbox: ServerMessage[] = [];
      const waiters: { type: string; resolve: (m: ServerMessage) => void }[] = [];
      socket.addEventListener('message', (event) => {
        const message = JSON.parse(String(event.data)) as ServerMessage;
        const waiter = waiters.find((w) => w.type === message.type);
        if (waiter) {
          waiters.splice(waiters.indexOf(waiter), 1);
          waiter.resolve(message);
        } else inbox.push(message);
      });
      await once(socket, 'open');
      const next = <T extends ServerMessage['type']>(type: T) =>
        new Promise<Extract<ServerMessage, { type: T }>>((resolve) => {
          const index = inbox.findIndex((m) => m.type === type);
          if (index >= 0) resolve(inbox.splice(index, 1)[0] as Extract<ServerMessage, { type: T }>);
          else waiters.push({ type, resolve: resolve as (m: ServerMessage) => void });
        });
      return { socket, next, send: (m: unknown) => socket.send(JSON.stringify(m)) };
    };

    const host = await connect();
    host.send({ type: 'host:open', code, token: owner.token });
    await host.next('joined');

    const player = await connect();
    player.send({ type: 'join', code, nickname: 'Alice' });
    await player.next('joined');
    await host.next('player-joined');

    host.send({ type: 'host:next' });
    const { question: q } = await player.next('question');
    const good = quiz.body.questions[0]?.choices.find((c) => c.isCorrect);
    player.send({ type: 'answer', questionId: q.id, choiceId: good?.id });
    const reveal = await player.next('question-end');
    assert.equal(reveal.correctChoiceId, good?.id);
    assert.ok((reveal.you?.points ?? 0) >= 500);

    host.send({ type: 'host:next' });
    const end = await player.next('game-end');
    assert.equal(end.leaderboard[0]?.nickname, 'Alice');

    host.socket.close();
    player.socket.close();

    // La partie est enregistrée dans MongoDB en arrière-plan : on attend qu'elle apparaisse dans l'historique.
    let history: GameHistoryItem[] = [];
    for (let attempt = 0; attempt < 20 && !history.some((g) => g.code === code); attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      history = (await call<GameHistoryItem[]>('GET', '/api/games', undefined, owner.token)).body;
    }
    const saved = history.find((g) => g.code === code);
    assert.equal(saved?.leaderboard[0]?.nickname, 'Alice');
  });
});
