/** Stored instant as Unix epoch milliseconds (vendor-neutral). */
export type EpochMilliseconds = number;

export function parseEpochMillisecondsOrThrow(
  value: unknown,
  errorMessage = 'Expected epoch milliseconds',
): EpochMilliseconds {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  throw new Error(errorMessage);
}
