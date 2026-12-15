-- Schéma et données de test de Quiz Arena
-- Chargé automatiquement par docker-compose.yml à la première création du volume.

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE quizzes (
  id       SERIAL PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title    TEXT NOT NULL
);

-- Les choix sont un tableau de textes ; `answer` est l'indice de la bonne réponse (0, 1, 2…).
CREATE TABLE questions (
  id      SERIAL PRIMARY KEY,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  text    TEXT NOT NULL,
  choices TEXT[] NOT NULL,
  answer  INTEGER NOT NULL
);

-- Compte de démonstration : animateur@exemple.fr / motdepasse
-- Hash scrypt produit par back/src/adapters/security.ts (format scrypt$<sel>$<hash>).
INSERT INTO users (email, password_hash) VALUES
  ('animateur@exemple.fr',
   'scrypt$fmbwbpJgPiPr33mnQLglBg==$kE8Nn+u/iFMbK/nU5J6A30uOyyVnsf0nzcDtQftMV3SP7pVSif7co1/fOTyhdqMjurDI5WUy1Arlh4WinZVY9w==');

INSERT INTO quizzes (owner_id, title) VALUES
  (1, 'Les bases du web'),
  (1, 'TypeScript express');

INSERT INTO questions (quiz_id, text, choices, answer) VALUES
  (1, 'Quel code HTTP signifie « ressource créée » ?', ARRAY['200', '201', '204', '400'], 1),
  (1, 'Quelle méthode HTTP est idempotente ?', ARRAY['POST', 'PUT', 'PATCH'], 1),
  (1, 'Que signifie JSON ?', ARRAY['JavaScript Object Notation', 'Java Serialized Object Network'], 0),
  (2, 'Quel type accepte toute valeur mais oblige à la vérifier ?', ARRAY['any', 'unknown', 'never'], 1),
  (2, 'Que produit Partial<T> ?', ARRAY['Toutes les propriétés optionnelles', 'Toutes en lecture seule'], 0);
