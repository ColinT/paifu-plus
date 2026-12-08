export function getLastMatchingArrayElement<T, U extends T>(
  items: readonly T[],
  isMatch: (item: T) => item is U,
): U | undefined;
export function getLastMatchingArrayElement<T>(
  items: readonly T[],
  isMatch: (item: T) => boolean,
): T | undefined;
export function getLastMatchingArrayElement<T>(
  items: readonly T[],
  isMatch: (item: T) => boolean,
): T | undefined {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!;
    if (isMatch(item)) {
      return item;
    }
  }
  return undefined;
}
