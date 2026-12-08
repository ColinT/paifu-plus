import { TileId } from './tile-id.js';

const HONOR_DISPLAY_NAMES: Record<string, string> = {
  east: 'East',
  south: 'South',
  west: 'West',
  north: 'North',
  haku: 'Haku',
  hatsu: 'Hatsu',
  chun: 'Chun',
};

const SUIT_DISPLAY_NAMES: Record<string, string> = {
  man: 'Man',
  pin: 'Pin',
  sou: 'Sou',
};

/** Full words for table UI (not abbreviated suit letters). */
export function getTileDisplayLabel(tileId: TileId): string {
  const tileIdValue = tileId as string;
  if (tileIdValue.startsWith('honor.')) {
    const honorKey = tileIdValue.slice('honor.'.length);
    const honorLabel = HONOR_DISPLAY_NAMES[honorKey];
    if (honorLabel === undefined) {
      return tileIdValue;
    }
    return honorLabel;
  }

  const isRed = tileIdValue.endsWith('.red');
  const baseTileId = isRed ? tileIdValue.slice(0, -'.red'.length) : tileIdValue;
  const dotIndex = baseTileId.indexOf('.');
  if (dotIndex < 0) {
    return tileIdValue;
  }
  const suitKey = baseTileId.slice(0, dotIndex);
  const rank = baseTileId.slice(dotIndex + 1);
  const suitLabel = SUIT_DISPLAY_NAMES[suitKey] ?? suitKey;
  if (isRed) {
    return `Red ${rank} ${suitLabel}`;
  }
  return `${rank} ${suitLabel}`;
}
