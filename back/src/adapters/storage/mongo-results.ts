// Historique des parties dans MongoDB : un document par partie, écrit une fois, relu en entier.
import type { GameResult } from '@quiz-arena/shared';
import { MongoClient } from 'mongodb';
import type { GameResultRepository } from '../../application/ports.ts';

export function createMongoResultRepository(url: string): GameResultRepository {
  const results = new MongoClient(url).db().collection<GameResult>('results');
  return {
    async save(result) {
      await results.insertOne({ ...result }); // copie : insertOne ajoute un _id à l'objet reçu
    },
    listByHost: (hostId) => results.find({ hostId }, { projection: { _id: 0 } }).toArray(),
  };
}
