// Une partie en cours, gardée en mémoire. Cette classe ne connaît ni WebSocket ni base de données :
// elle reçoit des `Connection` pour envoyer des messages et une `Clock` pour le temps,
// ce qui permet de la tester sans réseau et sans attendre (voir test/game.test.ts).
import type { GameStatus, LeaderboardEntry, PublicQuestion, Question, Quiz, ServerMessage } from '@quiz-arene/shared';
import type { AnswerRecord, GameRecord } from '../db/mongo.ts';
import { computeScore } from './score.ts';

export interface Connection {
  send(message: ServerMessage): void;
}

export interface Clock {
  now(): number;
  /** Programme `callback` et renvoie une fonction qui l'annule. */
  schedule(callback: () => void, delayMs: number): () => void;
}

export const systemClock: Clock = {
  now: () => Date.now(),
  schedule: (callback, delayMs) => {
    const timer = setTimeout(callback, delayMs);
    return () => clearTimeout(timer);
  },
};

/** Erreur de règle du jeu : son message est renvoyé tel quel au joueur. */
export class GameError extends Error {}

export const MAX_PLAYERS = 100;

interface Player {
  nickname: string;
  score: number;
  connection: Connection | null; // null : joueur déconnecté, il garde son score
}

interface OpenQuestion {
  question: Question;
  startedAt: number;
  answered: Map<string, AnswerRecord>; // clé : pseudo en minuscules
  cancelTimer: () => void;
}

export interface GameOptions {
  code: string;
  quiz: Quiz;
  hostId: number;
  clock?: Clock;
  onEnd?: (record: GameRecord) => void;
}

export class Game {
  readonly code: string;
  readonly quiz: Quiz;
  readonly hostId: number;
  readonly createdAt: number;
  status: GameStatus = 'lobby';

  private readonly clock: Clock;
  private readonly onEnd: (record: GameRecord) => void;
  private readonly players = new Map<string, Player>(); // clé : pseudo en minuscules
  private host: Connection | null = null;
  private index = -1;
  private open: OpenQuestion | null = null;
  private lastReveal: Extract<ServerMessage, { type: 'question-end' }> | null = null;
  private readonly answers: AnswerRecord[] = [];
  private startedAt: number | null = null;

  constructor(options: GameOptions) {
    this.code = options.code;
    this.quiz = options.quiz;
    this.hostId = options.hostId;
    this.clock = options.clock ?? systemClock;
    this.onEnd = options.onEnd ?? (() => {});
    this.createdAt = this.clock.now();
  }

  get playerCount(): number {
    return this.players.size;
  }

  // --- Animateur -------------------------------------------------------------

  /** L'animateur ouvre (ou rouvre après un rechargement) l'écran de la partie. */
  attachHost(connection: Connection): void {
    this.host = connection;
    connection.send(this.joinedMessage());
    // Un animateur qui recharge la page retrouve l'état en cours.
    if (this.status === 'question' && this.open) {
      connection.send(this.questionMessage());
      connection.send({ type: 'answer-count', count: this.open.answered.size, total: this.connectedPlayers() });
    } else if (this.status === 'reveal' && this.lastReveal) {
      connection.send(this.lastReveal);
    } else if (this.status === 'ended') {
      connection.send({ type: 'game-end', leaderboard: this.leaderboard() });
    }
  }

  detachHost(connection: Connection): void {
    if (this.host === connection) this.host = null;
  }

  /** Bouton « suivant » de l'animateur : lancer, clore la question en cours, passer à la suivante, finir. */
  next(): void {
    switch (this.status) {
      case 'lobby':
        if (this.players.size === 0) throw new GameError('Attendez au moins un joueur');
        this.startedAt = this.clock.now();
        this.startQuestion();
        break;
      case 'question':
        this.closeQuestion();
        break;
      case 'reveal':
        if (this.index + 1 < this.quiz.questions.length) this.startQuestion();
        else this.end();
        break;
      case 'ended':
        break;
    }
  }

  // --- Joueurs ---------------------------------------------------------------

  /** Ajoute un joueur dans le salon. Renvoie le pseudo retenu. */
  join(rawNickname: string, connection: Connection): string {
    const nickname = rawNickname.trim();
    const key = nickname.toLowerCase();
    if (this.status !== 'lobby') throw new GameError('La partie a déjà commencé');
    if (!nickname) throw new GameError('Choisissez un pseudo');
    if (this.players.has(key)) throw new GameError('Ce pseudo est déjà pris dans cette partie');
    if (this.players.size >= MAX_PLAYERS) throw new GameError('La partie est complète');

    this.players.set(key, { nickname, score: 0, connection });
    connection.send(this.joinedMessage());
    this.broadcast({ type: 'player-joined', nickname }, connection);
    return nickname;
  }

  leave(nickname: string): void {
    const key = nickname.toLowerCase();
    const player = this.players.get(key);
    if (!player) return;
    if (this.status === 'lobby') {
      this.players.delete(key);
      this.broadcast({ type: 'player-left', nickname });
    } else {
      player.connection = null;
      // Si tous les joueurs encore là ont répondu, inutile d'attendre la fin du temps.
      if (this.open && this.everyoneAnswered()) this.closeQuestion();
    }
  }

  answer(nickname: string, questionId: number, choiceId: number): void {
    const key = nickname.toLowerCase();
    const player = this.players.get(key);
    const open = this.open;
    if (!player) throw new GameError('Joueur inconnu');
    if (this.status !== 'question' || !open || open.question.id !== questionId) {
      throw new GameError('Cette question est terminée');
    }
    if (open.answered.has(key)) throw new GameError('Vous avez déjà répondu');

    const durationMs = open.question.timeLimitS * 1000;
    const elapsedMs = this.clock.now() - open.startedAt;
    if (elapsedMs > durationMs) throw new GameError('Temps écoulé');

    const choice = open.question.choices.find((c) => c.id === choiceId);
    if (!choice) throw new GameError('Choix inconnu');

    const points = computeScore(choice.isCorrect, elapsedMs, durationMs);
    player.score += points;
    const record: AnswerRecord = {
      questionId,
      nickname: player.nickname,
      choiceId,
      correct: choice.isCorrect,
      timeMs: elapsedMs,
      points,
    };
    open.answered.set(key, record);
    this.answers.push(record);

    player.connection?.send({ type: 'answer-received' });
    this.host?.send({ type: 'answer-count', count: open.answered.size, total: this.connectedPlayers() });
    if (this.everyoneAnswered()) this.closeQuestion();
  }

  // --- Déroulé ---------------------------------------------------------------

  private startQuestion(): void {
    this.index++;
    const question = this.quiz.questions[this.index];
    if (!question) throw new GameError('Question introuvable');
    const cancelTimer = this.clock.schedule(() => this.closeQuestion(), question.timeLimitS * 1000);
    this.open = { question, startedAt: this.clock.now(), answered: new Map(), cancelTimer };
    this.status = 'question';
    this.lastReveal = null;
    this.broadcast(this.questionMessage());
    this.host?.send({ type: 'answer-count', count: 0, total: this.connectedPlayers() });
  }

  private closeQuestion(): void {
    const open = this.open;
    if (this.status !== 'question' || !open) return;
    open.cancelTimer();
    this.open = null;
    this.status = 'reveal';

    const correct = open.question.choices.find((choice) => choice.isCorrect);
    const leaderboard = this.leaderboard();
    const reveal = {
      type: 'question-end',
      correctChoiceId: correct?.id ?? -1,
      leaderboard,
      isLast: this.index + 1 >= this.quiz.questions.length,
    } as const;
    this.lastReveal = reveal;
    this.host?.send(reveal);

    // Chaque joueur reçoit en plus son propre résultat.
    for (const [key, player] of this.players) {
      const rank = leaderboard.findIndex((entry) => entry.nickname === player.nickname) + 1;
      const points = open.answered.get(key)?.points ?? 0;
      player.connection?.send({ ...reveal, you: { points, score: player.score, rank } });
    }
  }

  private end(): void {
    this.status = 'ended';
    const leaderboard = this.leaderboard();
    this.broadcast({ type: 'game-end', leaderboard });
    this.onEnd({
      code: this.code,
      quizId: this.quiz.id,
      quizTitle: this.quiz.title,
      hostId: this.hostId,
      startedAt: new Date(this.startedAt ?? this.createdAt),
      endedAt: new Date(this.clock.now()),
      questions: this.quiz.questions.map(({ id, text }) => ({ id, text })),
      players: leaderboard,
      answers: this.answers,
    });
  }

  // --- Outils ----------------------------------------------------------------

  leaderboard(): LeaderboardEntry[] {
    return [...this.players.values()]
      .map(({ nickname, score }) => ({ nickname, score }))
      .sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));
  }

  private connectedPlayers(): number {
    let count = 0;
    for (const player of this.players.values()) if (player.connection) count++;
    return count;
  }

  private everyoneAnswered(): boolean {
    if (!this.open) return false;
    for (const [key, player] of this.players) {
      if (player.connection && !this.open.answered.has(key)) return false;
    }
    return true;
  }

  /** La question telle que la voient les joueurs : sans `isCorrect`. */
  private questionMessage(): ServerMessage {
    const open = this.open;
    if (!open) throw new GameError('Aucune question en cours');
    const { id, text, timeLimitS, choices } = open.question;
    const question: PublicQuestion = { id, text, timeLimitS, choices: choices.map(({ id, label }) => ({ id, label })) };
    const remainingMs = Math.max(timeLimitS * 1000 - (this.clock.now() - open.startedAt), 0);
    return { type: 'question', question, index: this.index, total: this.quiz.questions.length, remainingMs };
  }

  private joinedMessage(): ServerMessage {
    return {
      type: 'joined',
      code: this.code,
      quizTitle: this.quiz.title,
      players: [...this.players.values()].map((player) => player.nickname),
    };
  }

  /** Envoie à l'animateur et à tous les joueurs connectés, sauf `except`. */
  private broadcast(message: ServerMessage, except?: Connection): void {
    if (this.host && this.host !== except) this.host.send(message);
    for (const player of this.players.values()) {
      if (player.connection && player.connection !== except) player.connection.send(message);
    }
  }
}
