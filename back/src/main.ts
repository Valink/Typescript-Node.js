// Point d'entrée et « racine de composition » : le seul fichier qui choisit les adaptateurs
// et les branche sur l'application. Changer de stockage, c'est changer une ligne ici (ou STORAGE dans .env).
import { createServer } from 'node:http';
import { createAuthService } from './application/auth.ts';
import { createGameService } from './application/games.ts';
import { createQuizService } from './application/quizzes.ts';
import { createApp } from './adapters/http/app.ts';
import { createJwtTokens, scryptHasher } from './adapters/security.ts';
import { attachSocketServer } from './adapters/socket.ts';
import { createFileResultRepository } from './adapters/storage/file-results.ts';
import { createMongoResultRepository } from './adapters/storage/mongo-results.ts';
import { createPgQuizRepository, createPgUserRepository, createPool } from './adapters/storage/postgres.ts';
import { config } from './config.ts';

const pool = createPool(config.databaseUrl);
const results =
  config.storage === 'file' ? createFileResultRepository(config.dataDir) : createMongoResultRepository(config.mongoUrl);

const auth = createAuthService(createPgUserRepository(pool), scryptHasher, createJwtTokens(config.jwtSecret));
const quizzes = createQuizService(createPgQuizRepository(pool));
const games = createGameService(quizzes, results);

const server = createServer(createApp({ auth, quizzes, games }));
attachSocketServer(server, auth, games);
server.listen(config.port, () => {
  console.log(`API sur http://localhost:${config.port}/api (doc : /api/docs), historique : ${config.storage}`);
});
