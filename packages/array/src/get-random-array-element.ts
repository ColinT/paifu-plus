function getRandomArrayIndex(length: number): number {
  const randomValues = new Uint32Array(1);
  globalThis.crypto.getRandomValues(randomValues);
  return randomValues[0]! % length;
}

/** Uniform-ish pick from a non-empty array (game convenience; not for cryptography). */
export function getRandomArrayElement<T>(items: readonly T[]): T {
  if (items.length === 0) {
    throw new Error('getRandomArrayElement requires a non-empty array');
  }
  return items[getRandomArrayIndex(items.length)]!;
}
