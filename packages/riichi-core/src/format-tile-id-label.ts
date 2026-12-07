const HONOR_SHORT: Readonly<Record<string, string>> = {
  east: 'E',
  south: 'S',
  west: 'W',
  north: 'N',
  haku: 'P',
  hatsu: 'F',
  chun: 'C',
};

/**
 * Human-readable label for a catalog tile id (`riichi.m.5`, `riichi.z.east`, …).
 * Not tenhou numeric codes.
 */
export function formatTileIdLabel(tileId: string): string {
  const parts = tileId.split('.');
  if (parts[0] !== 'riichi' || parts.length < 3) {
    return tileId;
  }
  const suit = parts[1];
  if (suit === 'z') {
    const honor = parts[2] ?? '';
    return HONOR_SHORT[honor] ?? honor;
  }
  const rank = parts[2];
  if (rank === undefined) {
    return tileId;
  }
  const suitSuffix = suit === 'm' ? 'm' : suit === 'p' ? 'p' : suit === 's' ? 's' : suit;
  const isRed = parts[3] === 'red';
  return isRed ? `${rank}${suitSuffix}*` : `${rank}${suitSuffix}`;
}
