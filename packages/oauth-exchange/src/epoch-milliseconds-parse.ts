/** Stored instant as Unix epoch milliseconds (vendor-neutral). */
export type EpochMilliseconds = number;

function readLegacyFirestoreTimestampMillis(value: object): number | undefined {
  if (!('toMillis' in value)) {
    return undefined;
  }
  const toMillis = (value as { toMillis: unknown }).toMillis;
  if (typeof toMillis !== 'function') {
    return undefined;
  }
  const millis = toMillis.call(value);
  if (typeof millis !== 'number' || !Number.isFinite(millis)) {
    return undefined;
  }
  return millis;
}

export function parseEpochMillisecondsOrThrow(
  value: unknown,
  errorMessage = 'Expected epoch milliseconds',
): EpochMilliseconds {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'object' && value !== null) {
    const legacyMillis = readLegacyFirestoreTimestampMillis(value);
    if (legacyMillis !== undefined) {
      return legacyMillis;
    }
  }
  throw new Error(errorMessage);
}
