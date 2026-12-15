// Une partie en cours. Pur domaine : pas de réseau, pas de base, pas de minuteur.
// L'animateur fait avancer la partie avec next() ; l'adaptateur temps réel diffuse l'état.
import type { LeaderboardEntry, PublicQuestion, Quiz } from '@quiz-arena/shared';
import { AppError } from './errors.ts';

type Status = 'lobby' | 'question' | 'reveal' | 'ended';

export class Game {
  readonly code: string;
  readonly quiz: Quiz;
  readonly hostId: number;
  status: Status = 'lobby';
  private index = -1;
  private readonly scores = new Map<string, number>();
  private readonly answered = new Set<string>();

  constructor(code: string, quiz: Quiz, hostId: number) {
    this.code = code;
    this.quiz = quiz;
    this.hostId = hostId;
  }

  join(nickname: string): void {
    if (this.scores.has(nickname)) throw new AppError('conflict', 'Ce pseudo est déjà pris');
    this.scores.set(nickname, 0);
  }

  /** lobby → question → reveal → question → … → ended */
  next(): void {
    if (this.status === 'question') {
      this.status = 'reveal';
    } else if (this.status !== 'ended') {
      this.index++;
      this.answered.clear();
      this.status = this.index < this.quiz.questions.length ? 'question' : 'ended';
    }
  }

  answer(nickname: string, choice: number): void {
    if (this.status !== 'question') throw new AppError('invalid', 'Pas de question en cours');
    if (this.answered.has(nickname)) throw new AppError('conflict', 'Vous avez déjà répondu');
    this.answered.add(nickname);
    if (choice === this.current().answer) this.scores.set(nickname, (this.scores.get(nickname) ?? 0) + 1);
  }

  /** La question telle que la voient les joueurs : sans la réponse. */
  publicQuestion(): PublicQuestion {
    const { text, choices } = this.current();
    return { text, choices, index: this.index, total: this.quiz.questions.length };
  }

  correctAnswer(): number {
    return this.current().answer;
  }

  players(): string[] {
    return [...this.scores.keys()];
  }

  leaderboard(): LeaderboardEntry[] {
    return [...this.scores].map(([nickname, score]) => ({ nickname, score })).sort((a, b) => b.score - a.score);
  }

  private current() {
    const question = this.quiz.questions[this.index];
    if (!question) throw new AppError('invalid', 'Pas de question en cours');
    return question;
  }
}
