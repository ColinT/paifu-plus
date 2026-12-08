import { parseNonEmptyTrimmedStringOrThrow } from '@paifu/parse';

/** Opaque tile catalog id on the match wire (ruleset-defined string). */
export type WireTileId = string;

export function parseWireTileId(raw: unknown, path: string): WireTileId {
  return parseNonEmptyTrimmedStringOrThrow(raw, `${path} must be a non-empty string`);
}

export function parseWireTileIdArray(raw: unknown, path: string): readonly WireTileId[] {
  if (!Array.isArray(raw)) {
    throw new Error(`${path} must be an array`);
  }
  return raw.map((entry, index) => parseWireTileId(entry, `${path}[${index}]`));
}
