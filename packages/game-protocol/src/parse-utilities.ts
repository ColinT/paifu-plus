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

export function parseNumberOrThrow(value: unknown, errorMessage = 'Expected a number'): number {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new Error(errorMessage);
  }
  return value;
}

export function parseWireMessageTypeOrThrow(
  record: Record<string, unknown>,
  expectedType: string,
  messageLabel: string,
): void {
  const wireType = record['type'];
  if (wireType !== expectedType) {
    throw new Error(
      `${messageLabel} expects wire field "type" to be "${expectedType}", got ${String(wireType)}`,
    );
  }
}
