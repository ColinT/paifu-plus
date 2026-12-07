/** Stored instant as Unix epoch milliseconds (vendor-neutral). */
export type EpochMilliseconds = number;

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

export function parseBooleanOrThrow(value: unknown, errorMessage = 'Expected a boolean'): boolean {
  if (typeof value !== 'boolean') {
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

/** `label` is used in errors: `{label} must be an array` and `{label}[i] must be a number`. */
export function parseNumberArrayOrThrow(value: unknown, label: string): number[] {
  if (!Array.isArray(value)) {
    throw new Error(`${label} must be an array`);
  }
  return value.map((element, index) =>
    parseNumberOrThrow(element, `${label}[${index}] must be a number`),
  );
}

export function parseEpochMillisecondsOrThrow(
  value: unknown,
  errorMessage = 'Expected epoch milliseconds',
): EpochMilliseconds {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  throw new Error(errorMessage);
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

/** Wire string values of a TypeScript string `enum`. */
export function stringEnumWireValues<const TEnum extends Record<string, string>>(
  enumObject: TEnum,
): Array<TEnum[keyof TEnum]> {
  return Object.values(enumObject).filter(
    (value): value is TEnum[keyof TEnum] => typeof value === 'string',
  );
}

/** `ReadonlySet` of wire values for a TypeScript string `enum`. */
export function stringEnumWireValueSet<const TEnum extends Record<string, string>>(
  enumObject: TEnum,
): ReadonlySet<TEnum[keyof TEnum]> {
  return new Set(stringEnumWireValues(enumObject));
}

/** Comma-separated wire values (for parse error messages). */
export function stringEnumAllowedList<const TEnum extends Record<string, string>>(
  enumObject: TEnum,
): string {
  return [...stringEnumWireValueSet(enumObject)].join(', ');
}

/** Parses `raw` when it is a wire value of a string TypeScript `enum`. */
export function parseStringFromEnumOrThrow<
  const TEnum extends Record<string, string>,
  TValue extends TEnum[keyof TEnum] = TEnum[keyof TEnum],
>(raw: unknown, enumObject: TEnum, errorMessage?: string): TValue {
  const allowedValues = stringEnumWireValueSet(enumObject);
  const allowedList = [...allowedValues].join(', ');
  const defaultMessage = `Expected one of [${allowedList}], got ${String(raw)}`;
  if (typeof raw !== 'string' || !allowedValues.has(raw as TValue)) {
    throw new Error(errorMessage ?? defaultMessage);
  }
  return raw as TValue;
}
