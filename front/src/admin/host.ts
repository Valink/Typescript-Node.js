// Écran de l'animateur pendant une partie : à projeter devant la salle.
import type { LeaderboardEntry, PublicQuestion, ServerMessage } from '@quiz-arene/shared';
import { auth } from '../api.ts';
import { CHOICE_LETTERS, choiceClass, countdown, h, render, toast } from '../dom.ts';
import { connectRealtime } from '../realtime.ts';

/** Ouvre la partie `code` et renvoie la fonction qui ferme la connexion quand on quitte l'écran. */
export function showHost(app: HTMLElement, code: string): () => void {
  let players: string[] = [];
  let quizTitle = '';
  let question: PublicQuestion | null = null;
  let stopCountdown = () => {};

  const nextButton = h('button', { type: 'button', class: 'primary big' });
  nextButton.addEventListener('click', () => connection.send({ type: 'host:next' }));

  const joinUrl = `${location.origin}/?code=${code}`;

  const connection = connectRealtime(onMessage, () => {
    render(
      app,
      h('h1', null, 'Connexion perdue'),
      h(
        'p',
        null,
        'La partie continue sur le serveur. ',
        h('a', { href: `#/host/${code}`, onclick: () => location.reload() }, 'Se reconnecter'),
      ),
    );
  });
  connection.send({ type: 'host:open', code, token: auth.token ?? '' });

  function onMessage(message: ServerMessage): void {
    switch (message.type) {
      case 'joined':
        quizTitle = message.quizTitle;
        players = message.players;
        showLobby();
        break;
      case 'player-joined':
        players.push(message.nickname);
        showLobby();
        break;
      case 'player-left':
        players = players.filter((name) => name !== message.nickname);
        showLobby();
        break;
      case 'question':
        showQuestion(message);
        break;
      case 'answer-count': {
        const counter = document.getElementById('answer-count');
        if (counter) counter.textContent = `${message.count} / ${message.total} réponse(s)`;
        break;
      }
      case 'question-end':
        showReveal(message);
        break;
      case 'game-end':
        showEnd(message.leaderboard);
        break;
      case 'error':
        toast(message.message);
        break;
      case 'answer-received':
        break; // réservé aux joueurs
    }
  }

  function showLobby(): void {
    nextButton.textContent = 'Commencer';
    nextButton.disabled = players.length === 0;
    render(
      app,
      h(
        'section',
        { class: 'host-lobby' },
        h('h1', null, quizTitle),
        h('p', { class: 'lead' }, 'Rejoignez la partie sur ', h('strong', null, joinUrl.replace(/\?.*/, ''))),
        h('p', { class: 'game-code' }, code),
        h('p', { class: 'muted' }, 'ou ouvrez directement : ', h('a', { href: joinUrl, target: '_blank' }, joinUrl)),
        h('h2', null, `${players.length} joueur(s)`),
        h('ul', { class: 'players' }, ...players.map((name) => h('li', null, name))),
        nextButton,
      ),
    );
  }

  function showQuestion(message: Extract<ServerMessage, { type: 'question' }>): void {
    stopCountdown();
    question = message.question;
    const timer = h('div', { class: 'timer' });
    nextButton.textContent = 'Afficher la réponse';
    nextButton.disabled = false;
    render(
      app,
      h(
        'div',
        { class: 'title-row' },
        h('p', { class: 'muted' }, `Question ${message.index + 1} / ${message.total} · code ${code}`),
        h('p', { id: 'answer-count', class: 'muted' }),
      ),
      timer,
      h('h1', { class: 'question' }, question.text),
      choicesGrid(question, null),
      nextButton,
    );
    stopCountdown = countdown(timer, message.remainingMs, question.timeLimitS * 1000);
  }

  function showReveal(message: Extract<ServerMessage, { type: 'question-end' }>): void {
    stopCountdown();
    nextButton.textContent = message.isLast ? 'Voir le podium' : 'Question suivante';
    nextButton.disabled = false;
    render(
      app,
      question ? h('h1', { class: 'question' }, question.text) : null,
      question ? choicesGrid(question, message.correctChoiceId) : null,
      h('h2', null, 'Classement'),
      leaderboardList(message.leaderboard.slice(0, 10)),
      nextButton,
    );
  }

  function showEnd(leaderboard: LeaderboardEntry[]): void {
    stopCountdown();
    const [first, second, third] = leaderboard;
    const step = (entry: LeaderboardEntry | undefined, place: number) =>
      h(
        'div',
        { class: `podium-step place-${place}` },
        h('span', null, entry?.nickname ?? '–'),
        h('strong', null, entry?.score ?? ''),
        h('div', { class: 'block' }, place),
      );
    render(
      app,
      h('h1', null, 'Podium'),
      h('div', { class: 'podium' }, step(second, 2), step(first, 1), step(third, 3)),
      leaderboardList(leaderboard.slice(3, 10), 4),
      h(
        'p',
        null,
        h('a', { class: 'button', href: '#/quizzes' }, 'Retour à mes quiz'),
        ' ',
        h('a', { class: 'button', href: '#/history' }, 'Historique'),
      ),
    );
  }

  return () => {
    stopCountdown();
    connection.close();
  };
}

function choicesGrid(question: PublicQuestion, correctId: number | null): HTMLElement {
  return h(
    'div',
    { class: 'choices' },
    ...question.choices.map((choice, index) => {
      let state = '';
      if (correctId !== null) state = choice.id === correctId ? ' correct' : ' dimmed';
      return h(
        'div',
        { class: choiceClass(index) + state },
        h('span', { class: 'letter' }, CHOICE_LETTERS[index] ?? '?'),
        choice.label,
      );
    }),
  );
}

function leaderboardList(entries: LeaderboardEntry[], start = 1): HTMLElement {
  return h(
    'ol',
    { class: 'leaderboard', start },
    ...entries.map((entry) => h('li', null, h('span', null, entry.nickname), h('strong', null, entry.score))),
  );
}
