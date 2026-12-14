-- Schéma et données de test du projet Quiz Arène
-- Chargé automatiquement par docker-compose.yml à la première création du volume.

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name  TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE quizzes (
  id          SERIAL PRIMARY KEY,
  owner_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 120),
  description TEXT NOT NULL DEFAULT '',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE questions (
  id           SERIAL PRIMARY KEY,
  quiz_id      INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  position     INTEGER NOT NULL,
  text         TEXT NOT NULL,
  time_limit_s INTEGER NOT NULL DEFAULT 20 CHECK (time_limit_s BETWEEN 5 AND 120),
  UNIQUE (quiz_id, position) DEFERRABLE INITIALLY DEFERRED
);

CREATE TABLE choices (
  id          SERIAL PRIMARY KEY,
  question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  label       TEXT NOT NULL,
  is_correct  BOOLEAN NOT NULL DEFAULT false
);

CREATE INDEX ON quizzes (owner_id);
CREATE INDEX ON questions (quiz_id);
CREATE INDEX ON choices (question_id);

-- Données de test ------------------------------------------------------------
-- Compte de démonstration : animateur@exemple.fr / motdepasse
-- Hash scrypt produit par back/src/passwords.ts (format scrypt$<sel>$<hash>).

INSERT INTO users (email, password_hash, display_name) VALUES
  ('animateur@exemple.fr',
   'scrypt$fmbwbpJgPiPr33mnQLglBg==$kE8Nn+u/iFMbK/nU5J6A30uOyyVnsf0nzcDtQftMV3SP7pVSif7co1/fOTyhdqMjurDI5WUy1Arlh4WinZVY9w==',
   'Animateur de démo');

INSERT INTO quizzes (owner_id, title, description) VALUES
  (1, 'Les bases du web', 'HTTP, JSON et navigateur'),
  (1, 'TypeScript express', 'Deux questions pour s''échauffer');

INSERT INTO questions (quiz_id, position, text, time_limit_s) VALUES
  (1, 1, 'Quel code HTTP signifie « ressource créée » ?', 20),
  (1, 2, 'Quelle méthode HTTP est idempotente ?', 20),
  (1, 3, 'Que signifie JSON ?', 15),
  (2, 1, 'Quel type accepte toute valeur mais oblige à la vérifier avant usage ?', 20),
  (2, 2, 'Que produit Partial<T> ?', 20);

INSERT INTO choices (question_id, label, is_correct) VALUES
  (1, '200', false), (1, '201', true),  (1, '204', false), (1, '400', false),
  (2, 'POST', false), (2, 'PUT', true), (2, 'PATCH', false),
  (3, 'JavaScript Object Notation', true), (3, 'Java Serialized Object Network', false),
  (4, 'any', false), (4, 'unknown', true), (4, 'never', false), (4, 'object', false),
  (5, 'Un type où toutes les propriétés sont optionnelles', true),
  (5, 'Un type où toutes les propriétés sont en lecture seule', false),
  (5, 'Un type sans propriétés', false);
