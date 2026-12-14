// Back-office : l'espace de l'animateur. Navigation par le hash de l'URL (#/quizzes, #/host/K7Q2ZP…).
import '../style.css';
import { api, auth, setUnauthorizedHandler } from '../api.ts';
import { byId, h, render, toast } from '../dom.ts';
import { showHistory } from './history.ts';
import { showHost } from './host.ts';
import { showEditor, showQuizzes } from './quizzes.ts';

const app = byId('app');
const header = byId('header');

/** Chaque écran peut renvoyer une fonction de nettoyage (fermer un WebSocket, arrêter un minuteur). */
let cleanup: (() => void) | undefined;

export function navigate(path: string): void {
  location.hash = path;
}

async function route(): Promise<void> {
  cleanup?.();
  cleanup = undefined;
  const path = location.hash.slice(1) || '/quizzes';

  if (!auth.token) {
    renderHeader(null);
    showLogin();
    return;
  }

  try {
    renderHeader(await api.me());
    const editMatch = path.match(/^\/quizzes\/(\d+)$/);
    const hostMatch = path.match(/^\/host\/([A-Z0-9]{6})$/);
    if (editMatch) await showEditor(app, Number(editMatch[1]));
    else if (hostMatch) cleanup = showHost(app, hostMatch[1] as string);
    else if (path === '/history') await showHistory(app);
    else await showQuizzes(app);
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Erreur inattendue');
  }
}

function renderHeader(user: { displayName: string } | null): void {
  if (!user) {
    render(header, h('a', { class: 'logo', href: '#/' }, 'Quiz Arène'));
    return;
  }
  const logout = h('button', { type: 'button', class: 'link' }, 'Déconnexion');
  logout.addEventListener('click', () => {
    auth.clear();
    navigate('/');
    void route();
  });
  render(
    header,
    h('a', { class: 'logo', href: '#/quizzes' }, 'Quiz Arène'),
    h('nav', null, h('a', { href: '#/quizzes' }, 'Mes quiz'), h('a', { href: '#/history' }, 'Historique')),
    h('span', { class: 'muted' }, user.displayName),
    logout,
  );
}

function showLogin(): void {
  let mode: 'login' | 'register' = 'login';

  const email = h('input', { type: 'email', required: true, autocomplete: 'email' });
  const password = h('input', { type: 'password', required: true, minLength: 8, autocomplete: 'current-password' });
  const displayName = h('input', { required: true, maxLength: 50, autocomplete: 'name' });
  const nameLabel = h('label', null, 'Nom affiché', displayName);
  const submit = h('button', { type: 'submit', class: 'primary' });
  const toggle = h('button', { type: 'button', class: 'link' });

  const update = () => {
    nameLabel.hidden = mode === 'login';
    displayName.required = mode === 'register';
    submit.textContent = mode === 'login' ? 'Se connecter' : 'Créer mon compte';
    toggle.textContent = mode === 'login' ? 'Pas encore de compte ? En créer un' : "J'ai déjà un compte";
    password.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  };
  toggle.addEventListener('click', () => {
    mode = mode === 'login' ? 'register' : 'login';
    update();
  });

  const form = h(
    'form',
    { class: 'card stack narrow' },
    h('h1', null, 'Espace animateur'),
    nameLabel,
    h('label', null, 'E-mail', email),
    h('label', null, 'Mot de passe (8 caractères minimum)', password),
    submit,
    toggle,
    h('p', { class: 'muted' }, 'Vous êtes joueur ? ', h('a', { href: '/' }, 'Rejoindre une partie')),
  );
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    submit.disabled = true;
    try {
      const credentials = { email: email.value, password: password.value };
      const result =
        mode === 'login'
          ? await api.login(credentials)
          : await api.register({ ...credentials, displayName: displayName.value });
      auth.save(result.token);
      await route();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Connexion impossible');
    } finally {
      submit.disabled = false;
    }
  });

  update();
  render(app, form);
}

setUnauthorizedHandler(() => {
  toast('Session expirée, reconnectez-vous');
  void route();
});
window.addEventListener('hashchange', () => void route());
void route();
