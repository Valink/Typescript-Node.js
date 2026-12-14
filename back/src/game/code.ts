import { randomInt } from 'node:crypto';

// Sans 0/O ni 1/I/L : un code projeté à l'écran doit se recopier sans hésitation.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function generateGameCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) code += ALPHABET[randomInt(ALPHABET.length)];
  return code;
}
