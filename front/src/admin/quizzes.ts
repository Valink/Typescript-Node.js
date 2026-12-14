// Liste des quiz et éditeur d'un quiz (CRUD du back-office).
import type { Question, QuestionInput, Quiz } from '@quiz-arene/shared';
import { api } from '../api.ts';
import { CHOICE_LETTERS, choiceClass, h, render, toast } from '../dom.ts';

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : 'Erreur inattendue');

/** Lance une partie puis ouvre l'écran animateur. */
async function launch(quizId: number): Promise<void> {
  try {
    const { code } = await api.createGame(quizId);
    location.hash = `/host/${code}`;
  } catch (error) {
    toast(errorMessage(error));
  }
}

// --- Liste --------------------------------------------------------------------------

export async function showQuizzes(app: HTMLElement): Promise<void> {
  const quizzes = await api.listQuizzes();

  const title = h('input', { required: true, maxLength: 120, placeholder: 'Titre du nouveau quiz' });
  const form = h('form', { class: 'inline' }, title, h('button', { type: 'submit', class: 'primary' }, 'Créer'));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const quiz = await api.createQuiz({ title: title.value });
      location.hash = `/quizzes/${quiz.id}`;
    } catch (error) {
      toast(errorMessage(error));
    }
  });

  const cards = quizzes.map((quiz) => {
    const play = h('button', { type: 'button', class: 'primary', disabled: quiz.questionCount === 0 }, '▶ Lancer');
    play.addEventListener('click', () => void launch(quiz.id));
    const remove = h('button', { type: 'button', class: 'danger' }, 'Supprimer');
    remove.addEventListener('click', async () => {
      if (!confirm(`Supprimer « ${quiz.title} » et toutes ses questions ?`)) return;
      try {
        await api.deleteQuiz(quiz.id);
        await showQuizzes(app);
      } catch (error) {
        toast(errorMessage(error));
      }
    });
    return h(
      'article',
      { class: 'card quiz-card' },
      h('h3', null, quiz.title),
      quiz.description ? h('p', null, quiz.description) : null,
      h('p', { class: 'muted' }, `${quiz.questionCount} question(s)`),
      h(
        'div',
        { class: 'actions' },
        play,
        h('a', { class: 'button', href: `#/quizzes/${quiz.id}` }, 'Modifier'),
        remove,
      ),
    );
  });

  render(
    app,
    h('h1', null, 'Mes quiz'),
    form,
    cards.length ? h('div', { class: 'grid' }, ...cards) : h('p', { class: 'muted' }, 'Aucun quiz pour le moment.'),
  );
}

// --- Éditeur -------------------------------------------------------------------------

export async function showEditor(app: HTMLElement, quizId: number): Promise<void> {
  const quiz = await api.getQuiz(quizId);
  const refresh = () => showEditor(app, quizId).catch((error: unknown) => toast(errorMessage(error)));

  // Titre et description : PATCH, modification partielle.
  const title = h('input', { required: true, maxLength: 120, value: quiz.title });
  const description = h('textarea', { maxLength: 500, rows: 2, value: quiz.description });
  const meta = h(
    'form',
    { class: 'card stack' },
    h('label', null, 'Titre', title),
    h('label', null, 'Description', description),
    h('div', { class: 'actions' }, h('button', { type: 'submit' }, 'Enregistrer')),
  );
  meta.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await api.patchQuiz(quizId, { title: title.value, description: description.value });
      toast('Quiz enregistré', 'info');
    } catch (error) {
      toast(errorMessage(error));
    }
  });

  const play = h(
    'button',
    { type: 'button', class: 'primary', disabled: quiz.questions.length === 0 },
    '▶ Lancer une partie',
  );
  play.addEventListener('click', () => void launch(quizId));
  const statsButton = h('button', { type: 'button' }, 'Statistiques');
  const statsBox = h('div');
  statsButton.addEventListener('click', () => void showStats(statsBox, quizId));

  render(
    app,
    h('p', null, h('a', { href: '#/quizzes' }, '← Mes quiz')),
    h('div', { class: 'title-row' }, h('h1', null, quiz.title), h('div', { class: 'actions' }, statsButton, play)),
    statsBox,
    meta,
    h('h2', null, `Questions (${quiz.questions.length})`),
    ...quiz.questions.map((question, index) => questionCard(quiz, question, index, refresh)),
    h('h2', null, 'Nouvelle question'),
    questionForm(undefined, async (input) => {
      await api.addQuestion(quizId, input);
      await refresh();
    }),
  );
}

function questionCard(quiz: Quiz, question: Question, index: number, refresh: () => Promise<void>): HTMLElement {
  const card = h('article', { class: 'card question-card' });

  const move = (delta: number) => async () => {
    try {
      await api.patchQuestion(question.id, { position: question.position + delta });
      await refresh();
    } catch (error) {
      toast(errorMessage(error));
    }
  };
  const up = h('button', { type: 'button', title: 'Monter', disabled: index === 0 }, '↑');
  const down = h('button', { type: 'button', title: 'Descendre', disabled: index === quiz.questions.length - 1 }, '↓');
  up.addEventListener('click', move(-1));
  down.addEventListener('click', move(1));

  const edit = h('button', { type: 'button' }, 'Modifier');
  edit.addEventListener('click', () => {
    render(
      card,
      questionForm(
        question,
        async (input) => {
          await api.patchQuestion(question.id, input);
          await refresh();
        },
        refresh,
      ),
    );
  });

  const remove = h('button', { type: 'button', class: 'danger' }, 'Supprimer');
  remove.addEventListener('click', async () => {
    if (!confirm('Supprimer cette question ?')) return;
    try {
      await api.deleteQuestion(question.id);
      await refresh();
    } catch (error) {
      toast(errorMessage(error));
    }
  });

  render(
    card,
    h(
      'div',
      { class: 'title-row' },
      h('h3', null, `${question.position}. ${question.text}`),
      h('span', { class: 'muted' }, `${question.timeLimitS} s`),
    ),
    h(
      'ul',
      { class: 'choice-list' },
      ...question.choices.map((choice, i) =>
        h(
          'li',
          { class: choice.isCorrect ? 'correct' : '' },
          `${CHOICE_LETTERS[i]}. ${choice.label}`,
          choice.isCorrect ? ' ✔' : '',
        ),
      ),
    ),
    h('div', { class: 'actions' }, up, down, edit, remove),
  );
  return card;
}

/** Formulaire d'ajout ou de modification d'une question : 2 à 4 choix, une bonne réponse. */
function questionForm(
  initial: Question | undefined,
  save: (input: QuestionInput) => Promise<void>,
  cancel?: () => Promise<void>,
): HTMLFormElement {
  const groupName = `correct-${initial?.id ?? 'new'}`;
  const text = h('input', {
    required: true,
    maxLength: 200,
    value: initial?.text ?? '',
    placeholder: 'Intitulé de la question',
  });
  const time = h('input', {
    type: 'number',
    min: '5',
    max: '120',
    required: true,
    value: String(initial?.timeLimitS ?? 20),
  });

  const rows = CHOICE_LETTERS.map((letter, i) => {
    const choice = initial?.choices[i];
    const label = h('input', {
      maxLength: 80,
      value: choice?.label ?? '',
      placeholder: i < 2 ? `Choix ${letter}` : `Choix ${letter} (facultatif)`,
    });
    const correct = h('input', {
      type: 'radio',
      name: groupName,
      checked: choice?.isCorrect ?? i === 0,
      title: 'Bonne réponse',
    });
    return {
      label,
      correct,
      row: h('div', { class: `choice-row ${choiceClass(i)}` }, h('span', { class: 'letter' }, letter), label, correct),
    };
  });

  const submit = h('button', { type: 'submit', class: 'primary' }, initial ? 'Enregistrer' : 'Ajouter la question');
  const cancelButton = cancel ? h('button', { type: 'button' }, 'Annuler') : null;
  cancelButton?.addEventListener('click', () => void cancel?.());

  const form = h(
    'form',
    { class: 'card stack' },
    h('label', null, 'Question', text),
    h('label', { class: 'short' }, 'Durée (secondes)', time),
    h('fieldset', null, h('legend', null, 'Choix (cochez la bonne réponse)'), ...rows.map((r) => r.row)),
    h('div', { class: 'actions' }, submit, cancelButton),
  );

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const choices = rows
      .filter((r) => r.label.value.trim() !== '')
      .map((r) => ({ label: r.label.value.trim(), isCorrect: r.correct.checked }));
    // Contrôle côté client pour un retour immédiat ; le serveur revalide de toute façon.
    if (choices.length < 2) return toast('Renseignez au moins deux choix');
    if (choices.filter((c) => c.isCorrect).length !== 1) return toast('Cochez la bonne réponse sur un choix renseigné');
    submit.disabled = true;
    try {
      await save({ text: text.value, timeLimitS: Number(time.value), choices });
    } catch (error) {
      toast(errorMessage(error));
      submit.disabled = false;
    }
  });
  return form;
}

async function showStats(box: HTMLElement, quizId: number): Promise<void> {
  try {
    const stats = await api.quizStats(quizId);
    render(
      box,
      h(
        'section',
        { class: 'card' },
        h('h2', null, `Statistiques sur ${stats.games} partie(s)`),
        h(
          'table',
          null,
          h(
            'thead',
            null,
            h('tr', null, h('th', null, 'Question'), h('th', null, 'Réponses'), h('th', null, 'Réussite')),
          ),
          h(
            'tbody',
            null,
            ...stats.questions.map((q) => {
              const rate = q.answers ? Math.round((100 * q.correct) / q.answers) : null;
              return h(
                'tr',
                null,
                h('td', null, q.text),
                h('td', null, q.answers),
                h('td', null, rate === null ? '–' : h('span', { class: 'bar', style: `--rate:${rate}%` }, `${rate} %`)),
              );
            }),
          ),
        ),
      ),
    );
  } catch (error) {
    toast(errorMessage(error));
  }
}
