import { parseNumberOrThrow } from '@paifu/parse';

export function parseNumberArrayWire(raw: unknown, label: string): number[] {
  if (!Array.isArray(raw)) throw new Error(`${label} must be an array`);
  return raw.map((value, index) =>
    parseNumberOrThrow(value, `${label}[${index}] must be a number`),
  );
}
