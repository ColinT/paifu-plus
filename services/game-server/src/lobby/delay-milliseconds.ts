/** Resolves after `milliseconds` — used to pace CPU seat turns so the table reads as "thinking". */
export function delayMilliseconds(milliseconds: number): Promise<void> {
  if (milliseconds <= 0) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}
