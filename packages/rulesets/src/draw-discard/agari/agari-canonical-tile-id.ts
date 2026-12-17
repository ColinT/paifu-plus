import { TileId } from '@paifu/tiles';

/** One representative {@link TileId} per agari multiset bucket (red fives fold into plain five). */
export const AGARI_CANONICAL_TILE_IDS_IN_ORDER: readonly TileId[] = [
  TileId.Man1,
  TileId.Man2,
  TileId.Man3,
  TileId.Man4,
  TileId.Man5,
  TileId.Man6,
  TileId.Man7,
  TileId.Man8,
  TileId.Man9,
  TileId.Pin1,
  TileId.Pin2,
  TileId.Pin3,
  TileId.Pin4,
  TileId.Pin5,
  TileId.Pin6,
  TileId.Pin7,
  TileId.Pin8,
  TileId.Pin9,
  TileId.Sou1,
  TileId.Sou2,
  TileId.Sou3,
  TileId.Sou4,
  TileId.Sou5,
  TileId.Sou6,
  TileId.Sou7,
  TileId.Sou8,
  TileId.Sou9,
  TileId.HonorEast,
  TileId.HonorSouth,
  TileId.HonorWest,
  TileId.HonorNorth,
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
];

const MAN_SUIT_SEQUENCE: readonly TileId[] = [
  TileId.Man1,
  TileId.Man2,
  TileId.Man3,
  TileId.Man4,
  TileId.Man5,
  TileId.Man6,
  TileId.Man7,
  TileId.Man8,
  TileId.Man9,
];

const PIN_SUIT_SEQUENCE: readonly TileId[] = [
  TileId.Pin1,
  TileId.Pin2,
  TileId.Pin3,
  TileId.Pin4,
  TileId.Pin5,
  TileId.Pin6,
  TileId.Pin7,
  TileId.Pin8,
  TileId.Pin9,
];

const SOU_SUIT_SEQUENCE: readonly TileId[] = [
  TileId.Sou1,
  TileId.Sou2,
  TileId.Sou3,
  TileId.Sou4,
  TileId.Sou5,
  TileId.Sou6,
  TileId.Sou7,
  TileId.Sou8,
  TileId.Sou9,
];

const NUMBERED_SUIT_SEQUENCES: readonly (readonly TileId[])[] = [
  MAN_SUIT_SEQUENCE,
  PIN_SUIT_SEQUENCE,
  SOU_SUIT_SEQUENCE,
];

/** Thirteen orphans wait types in the standard riichi set. */
export const KOKUSHI_AGARI_TILE_IDS: readonly TileId[] = [
  TileId.Man1,
  TileId.Man9,
  TileId.Pin1,
  TileId.Pin9,
  TileId.Sou1,
  TileId.Sou9,
  TileId.HonorEast,
  TileId.HonorSouth,
  TileId.HonorWest,
  TileId.HonorNorth,
  TileId.HonorHaku,
  TileId.HonorHatsu,
  TileId.HonorChun,
];

export function getAgariCanonicalTileId(tileId: TileId): TileId {
  switch (tileId) {
    case TileId.Man5Red:
      return TileId.Man5;
    case TileId.Pin5Red:
      return TileId.Pin5;
    case TileId.Sou5Red:
      return TileId.Sou5;
    default:
      return tileId;
  }
}

export function createEmptyAgariTileCounts(): Map<TileId, number> {
  const counts = new Map<TileId, number>();
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    counts.set(canonicalTileId, 0);
  }
  return counts;
}

export function addTileToAgariCounts(counts: Map<TileId, number>, tileId: TileId): void {
  const canonicalTileId = getAgariCanonicalTileId(tileId);
  const current = counts.get(canonicalTileId);
  if (current === undefined) {
    throw new Error(`tile id is outside the standard agari tile set: ${tileId as string}`);
  }
  counts.set(canonicalTileId, current + 1);
}

export function getNumberedSuitSequenceTripleAfter(
  startTileId: TileId,
): readonly [TileId, TileId, TileId] | null {
  for (const suitSequence of NUMBERED_SUIT_SEQUENCES) {
    const startIndex = suitSequence.indexOf(startTileId);
    if (startIndex >= 0 && startIndex <= 6) {
      return [startTileId, suitSequence[startIndex + 1]!, suitSequence[startIndex + 2]!];
    }
  }
  return null;
}
