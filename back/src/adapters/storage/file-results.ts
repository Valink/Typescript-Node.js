// Historique des parties dans un fichier plat au format JSON Lines : une partie par ligne.
// Ajouter une ligne (appendFile) n'oblige pas à relire ni réécrire tout le fichier.
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { GameResult } from '@quiz-arena/shared';
import type { GameResultRepository } from '../../application/ports.ts';

export function createFileResultRepository(dataDir: string): GameResultRepository {
  const file = path.join(dataDir, 'results.jsonl');
  return {
    async save(result) {
      await mkdir(dataDir, { recursive: true });
      await appendFile(file, `${JSON.stringify(result)}\n`);
    },
    async listByHost(hostId) {
      const text = await readFile(file, 'utf8').catch(() => ''); // pas encore de fichier : historique vide
      return text
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as GameResult)
        .filter((result) => result.hostId === hostId);
    },
  };
}
