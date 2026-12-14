import type { LeaderboardEntry } from '@quiz-arene/shared';
import { MongoClient, type ObjectId } from 'mongodb';
import { config } from '../config.ts';

export interface AnswerRecord {
  questionId: number;
  nickname: string;
  choiceId: number;
  correct: boolean;
  timeMs: number;
  points: number;
}

/** Une partie terminée : un seul document, écrit une fois, relu en entier. */
export interface GameRecord {
  code: string;
  quizId: number;
  quizTitle: string;
  hostId: number;
  startedAt: Date;
  endedAt: Date;
  questions: { id: number; text: string }[];
  players: LeaderboardEntry[];
  answers: AnswerRecord[];
}

export type GameDocument = GameRecord & { _id?: ObjectId };

// Le client se connecte tout seul à la première opération.
export const mongo = new MongoClient(config.mongoUrl, { serverSelectionTimeoutMS: 3000 });
export const games = mongo.db().collection<GameDocument>('games');

export async function ensureIndexes(): Promise<void> {
  await games.createIndex({ hostId: 1, endedAt: -1 });
  await games.createIndex({ quizId: 1 });
}
