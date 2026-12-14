// Front-office : l'écran du joueur, pensé pour un téléphone.
import type { LeaderboardEntry, ServerMessage } from '@quiz-arene/shared';
import '../style.css';
import { api } from '../api.ts';
import { byId, CHOICE_LETTERS, choiceClass, countdown, h, render, toast } from '../dom.ts';
import { connectRealtime, type RealtimeConnection } from '../realtime.ts';

const app = byId('app');

/** Tout l'état du joueur tient dans cet objet. */
const state = {
  connection: null as RealtimeConnection | null,
  nickname: '',
  quizTitle: '',
  players: [] as string[],
  chosenId: null as number | null,
  stopCountdown: () => {},
};

// --- Écran 1 : rejoindre --------------------------------------------------------

function showJoin(error?: string): void {
  state.connection?.close();
  state.connection = null;
  const codeFromUrl = new URLSearchParams(location.search).get('code') ?? '';

  const code = h('input', {
    name: 'code',
    required: true,
    maxLength: 6,
    autocomplete: 'off',
    placeholder: 'K7Q2ZP',
    value: codeFromUrl,
    class: 'code-input',
  });
  const nickname = h('input', {
    name: 'nickname',
    required: true,
    maxLength: 20,
    placeholder: 'Votre pseudo',
    value: localStorage.getItem('quiz-arene.nickname') ?? '',
  });
  const submit = h('button', { type: 'submit', class: 'primary big' }, 'Rejoindre');

  const form = h(
    'form',
    { class: 'card stack' },
    h('label', null, 'Code de la partie', code),
    h('label', null, 'Pseudo', nickname),
    error ? h('p', { class: 'error' }, error) : null,
    submit,
  );

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submit.disabled = true;
    const gameCode = code.value.trim().toUpperCase();
    try {
      // Vérifier le code en HTTP d'abord donne un message d'erreur clair avant d'ouvrir le WebSocket.
      const info = await api.getGame(gameCode);
      if (info.status !== 'lobby') throw new Error('Cette partie a déjà commencé');
    } catch (err) {
      submit.disabled = false;
      toast(err instanceof Error ? err.message : 'Partie introuvable');
      return;
    }
    localStorage.setItem('quiz-arene.nickname', nickname.value.trim());
    join(gameCode, nickname.value.trim());
  });

  render(app, h('h1', { class: 'logo' }, 'Quiz Arène'), form);
  (codeFromUrl ? nickname : code).focus();
}

function join(code: string, nickname: string): void {
  state.nickname = nickname;
  state.connection = connectRealtime(onMessage, () =>
    showJoin('La connexion avec la partie a été perdue. Si la partie a commencé, vous ne pouvez plus la rejoindre.'),
  );
  state.connection.send({ type: 'join', code, nickname });
}

// --- Messages du serveur ---------------------------------------------------------

function onMessage(message: ServerMessage): void {
  switch (message.type) {
    case 'joined':
      state.quizTitle = message.quizTitle;
      state.players = message.players;
      showLobby();
      break;
    case 'player-joined':
      state.players.push(message.nickname);
      showLobby();
      break;
    case 'player-left':
      state.players = state.players.filter((name) => name !== message.nickname);
      showLobby();
      break;
    case 'question':
      showQuestion(message);
      break;
    case 'answer-received':
      byId('status').textContent = 'Réponse enregistrée, attendez les autres…';
      break;
    case 'question-end':
      showReveal(message);
      break;
    case 'game-end':
      showEnd(message.leaderboard);
      break;
    case 'error':
      if (!state.players.length) {
        // Erreur à l'entrée dans la partie (pseudo pris, etc.) : retour au formulaire.
        showJoin(message.message);
      } else {
        toast(message.message);
      }
      break;
    case 'answer-count':
      break; // réservé à l'animateur
  }
}

// --- Écrans de jeu -----------------------------------------------------------------

function showLobby(): void {
  render(
    app,
    h('h1', null, state.quizTitle),
    h('p', { class: 'lead' }, `Vous êtes `, h('strong', null, state.nickname), `. La partie va commencer…`),
    h('p', { class: 'muted' }, `${state.players.length} joueur(s) dans la salle`),
    h('ul', { class: 'players' }, ...state.players.map((name) => h('li', null, name))),
  );
}

function showQuestion(message: Extract<ServerMessage, { type: 'question' }>): void {
  state.stopCountdown();
  state.chosenId = null;
  const { question } = message;
  const timer = h('div', { class: 'timer' });

  const buttons = question.choices.map((choice, index) => {
    const button = h(
      'button',
      { class: choiceClass(index), type: 'button' },
      h('span', { class: 'letter' }, CHOICE_LETTERS[index] ?? '?'),
      choice.label,
    );
    button.addEventListener('click', () => {
      if (state.chosenId !== null) return;
      state.chosenId = choice.id;
      for (const other of buttons) other.disabled = true;
      button.classList.add('chosen');
      state.connection?.send({ type: 'answer', questionId: question.id, choiceId: choice.id });
    });
    return button;
  });

  render(
    app,
    h('p', { class: 'muted' }, `Question ${message.index + 1} / ${message.total}`),
    timer,
    h('h2', { class: 'question' }, question.text),
    h('div', { class: 'choices' }, ...buttons),
    h('p', { id: 'status', class: 'muted' }, 'Choisissez vite !'),
  );
  state.stopCountdown = countdown(timer, message.remainingMs, question.timeLimitS * 1000);
}

function showReveal(message: Extract<ServerMessage, { type: 'question-end' }>): void {
  state.stopCountdown();
  const you = message.you;
  const correct = state.chosenId === message.correctChoiceId;
  const title = state.chosenId === null ? 'Temps écoulé' : correct ? 'Bonne réponse !' : 'Raté…';

  render(
    app,
    h(
      'div',
      { class: `result ${correct ? 'good' : 'bad'}` },
      h('h1', null, title),
      you ? h('p', { class: 'points' }, `+${you.points}`) : null,
    ),
    you ? h('p', { class: 'lead' }, `${you.score} points · ${you.rank}ᵉ sur ${message.leaderboard.length}`) : null,
    leaderboardList(message.leaderboard.slice(0, 5)),
    h('p', { class: 'muted' }, message.isLast ? 'Podium dans un instant…' : 'Question suivante dans un instant…'),
  );
}

function showEnd(leaderboard: LeaderboardEntry[]): void {
  state.stopCountdown();
  const rank = leaderboard.findIndex((entry) => entry.nickname === state.nickname) + 1;
  const replay = h('button', { class: 'primary', type: 'button' }, 'Rejoindre une autre partie');
  replay.addEventListener('click', () => showJoin());
  render(
    app,
    h('h1', null, 'Partie terminée'),
    rank ? h('p', { class: 'lead' }, `Vous terminez ${rank === 1 ? '1ᵉʳ 🏆' : `${rank}ᵉ`}`) : null,
    leaderboardList(leaderboard.slice(0, 10)),
    replay,
  );
}

function leaderboardList(entries: LeaderboardEntry[]): HTMLElement {
  return h(
    'ol',
    { class: 'leaderboard' },
    ...entries.map((entry) =>
      h(
        'li',
        { class: entry.nickname === state.nickname ? 'me' : '' },
        h('span', null, entry.nickname),
        h('strong', null, entry.score),
      ),
    ),
  );
}

showJoin();
