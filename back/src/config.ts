// Configuration lue dans les variables d'environnement (back/.env en développement).
const production = process.env.NODE_ENV === 'production';
if (production && !process.env.JWT_SECRET) throw new Error('La variable JWT_SECRET est obligatoire en production');

export const config = {
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://quiz:quiz@localhost:5432/quiz_arena',
  storage: process.env.STORAGE === 'file' ? 'file' : 'mongo',
  mongoUrl: process.env.MONGO_URL ?? 'mongodb://localhost:27017/quiz_arena',
  dataDir: process.env.DATA_DIR ?? 'data',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-a-changer',
} as const;
