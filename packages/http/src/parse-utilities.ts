export function parseRecordOrThrow(
  value: unknown,
  errorMessage = 'Expected a plain JSON object',
): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(errorMessage);
  }
  return value as Record<string, unknown>;
}

export function parseStringOrThrow(value: unknown, errorMessage = 'Expected a string'): string {
  if (typeof value !== 'string') {
    throw new Error(errorMessage);
  }
  return value;
}

export function parseNonEmptyTrimmedStringOrThrow(value: unknown, errorMessage: string): string {
  const stringValue = parseStringOrThrow(value, errorMessage);
  const trimmed = stringValue.trim();
  if (!trimmed) {
    throw new Error(errorMessage);
  }
  return trimmed;
}

export function parseNumberOrThrow(value: unknown, errorMessage = 'Expected a number'): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error(errorMessage);
  }
  return value;
}

/** Builds a `Set` that preserves literal union types for `parseStringFromSetOrThrow`. */
export function createStringSet<const T extends string>(...values: readonly T[]): ReadonlySet<T> {
  return new Set(values);
}

/** Parses `raw` when it is a string member of `allowedValues` (closed set / enum values). */
export function parseStringFromSetOrThrow<const T extends string>(
  raw: unknown,
  allowedValues: ReadonlySet<T>,
  errorMessage?: string,
): T {
  const allowedList = [...allowedValues].join(', ');
  const defaultMessage = `Expected one of [${allowedList}], got ${String(raw)}`;
  if (typeof raw !== 'string' || !allowedValues.has(raw as T)) {
    throw new Error(errorMessage ?? defaultMessage);
  }
  return raw as T;
}
