import { randomInt } from 'node:crypto';

/** Uniform pick from a non-empty array (game-server convenience; not for cryptography). */
export function getRandomArrayElement<T>(items: readonly T[]): T {
  if (items.length === 0) {
    throw new Error('getRandomArrayElement requires a non-empty array');
  }
  return items[randomInt(items.length)]!;
}
