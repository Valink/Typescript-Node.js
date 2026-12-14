// Historique des parties terminées (données lues dans MongoDB par l'API).
import { api } from '../api.ts';
import { h, render } from '../dom.ts';

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });

export async function showHistory(app: HTMLElement): Promise<void> {
  const games = await api.history();
  render(
    app,
    h('h1', null, 'Historique des parties'),
    games.length === 0
      ? h('p', { class: 'muted' }, 'Aucune partie terminée pour le moment.')
      : h(
          'table',
          null,
          h(
            'thead',
            null,
            h(
              'tr',
              null,
              h('th', null, 'Date'),
              h('th', null, 'Quiz'),
              h('th', null, 'Joueurs'),
              h('th', null, 'Podium'),
            ),
          ),
          h(
            'tbody',
            null,
            ...games.map((game) =>
              h(
                'tr',
                null,
                h('td', null, dateFormat.format(new Date(game.endedAt))),
                h('td', null, h('a', { href: `#/quizzes/${game.quizId}` }, game.quizTitle)),
                h('td', null, game.leaderboard.length),
                h(
                  'td',
                  null,
                  game.leaderboard
                    .slice(0, 3)
                    .map((entry, i) => `${['🥇', '🥈', '🥉'][i]} ${entry.nickname} (${entry.score})`)
                    .join('  '),
                ),
              ),
            ),
          ),
        ),
  );
}
