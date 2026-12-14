// Petit utilitaire pour créer des éléments du DOM sans innerHTML.
// Le texte passe par des nœuds texte : un pseudo comme "<img onerror=…>" s'affiche tel quel,
// il n'est jamais interprété comme du HTML (protection contre les failles XSS).

type Child = Node | string | number | null | undefined | false;

type Props<K extends keyof HTMLElementTagNameMap> = Partial<Omit<HTMLElementTagNameMap[K], 'style'>> & {
  class?: string;
  style?: string;
  dataset?: Record<string, string>;
};

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props<K> | null = null,
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (props) {
    const { class: className, style, dataset, ...rest } = props;
    if (className) element.className = className;
    if (style) element.setAttribute('style', style);
    if (dataset) Object.assign(element.dataset, dataset);
    Object.assign(element, rest);
  }
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    element.append(child instanceof Node ? child : String(child));
  }
  return element;
}

/** Remplace tout le contenu de `root`. */
export function render(root: Element, ...children: Child[]): void {
  root.replaceChildren();
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    root.append(child instanceof Node ? child : String(child));
  }
}

export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Élément #${id} introuvable`);
  return element as T;
}

/** Message temporaire en bas de l'écran. */
export function toast(message: string, kind: 'error' | 'info' = 'error'): void {
  const element = h('div', { class: `toast toast-${kind}`, role: 'status' }, message);
  document.body.append(element);
  setTimeout(() => element.remove(), 4000);
}

/** Lettres et couleurs des choix, identiques chez l'animateur et chez le joueur. */
export const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

export function choiceClass(index: number): string {
  return `choice choice-${index}`;
}

/** Compte à rebours qui met à jour `element` ; renvoie une fonction d'arrêt. */
export function countdown(element: HTMLElement, remainingMs: number, totalMs: number): () => void {
  const end = performance.now() + remainingMs;
  let frame = 0;
  const tick = () => {
    const left = Math.max(end - performance.now(), 0);
    element.textContent = String(Math.ceil(left / 1000));
    element.style.setProperty('--progress', String(left / totalMs));
    if (left > 0) frame = requestAnimationFrame(tick);
  };
  tick();
  return () => cancelAnimationFrame(frame);
}
