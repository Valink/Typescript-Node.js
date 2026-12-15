<script lang="ts">
  import { api } from '../composition.ts';
  import { saveToken } from '../session.svelte.ts';
  import { button, card, input, primary } from './styles.ts';

  let email = $state('');
  let password = $state('');
  let error = $state('');

  async function submit(action: 'login' | 'register') {
    try {
      saveToken((await api[action]({ email, password })).token);
    } catch (e) {
      error = (e as Error).message;
    }
  }
</script>

<form class="{card} mx-auto mt-8 flex max-w-sm flex-col gap-3" onsubmit={(e) => (e.preventDefault(), submit('login'))}>
  <h1 class="text-2xl font-bold">Espace animateur</h1>
  <input class={input} type="email" placeholder="E-mail" bind:value={email} required />
  <input class={input} type="password" placeholder="Mot de passe (8 caractères min.)" bind:value={password} required />
  {#if error}<p class="text-red-600">{error}</p>{/if}
  <button class={primary}>Se connecter</button>
  <button type="button" class={button} onclick={() => submit('register')}>Créer un compte</button>
</form>
