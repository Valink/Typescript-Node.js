// Configuration lue dans les variables d'environnement (fichier .env en développement).
// Aucune valeur de configuration n'est écrite ailleurs dans le code.

const production = process.env.NODE_ENV === 'production';

if (production && !process.env.JWT_SECRET) {
  throw new Error('La variable JWT_SECRET est obligatoire en production');
}

export const config = {
  production,
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://quiz:quiz@localhost:5432/quiz_arene',
  mongoUrl: process.env.MONGO_URL ?? 'mongodb://localhost:27017/quiz_arene',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-a-changer',
} as const;
