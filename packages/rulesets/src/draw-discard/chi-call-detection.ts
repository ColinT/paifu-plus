import { TileId } from '@paifu/tiles';

const MAN_TILES_IN_RANK_ORDER: readonly TileId[] = [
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

const PIN_TILES_IN_RANK_ORDER: readonly TileId[] = [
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

const SOU_TILES_IN_RANK_ORDER: readonly TileId[] = [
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

const NUMBERED_SUIT_TILES: readonly (readonly TileId[])[] = [
  MAN_TILES_IN_RANK_ORDER,
  PIN_TILES_IN_RANK_ORDER,
  SOU_TILES_IN_RANK_ORDER,
];

const RED_TILE_RANK_INDEX: Partial<Record<TileId, number>> = {
  [TileId.Man5Red]: 4,
  [TileId.Pin5Red]: 4,
  [TileId.Sou5Red]: 4,
};

function getRankIndexForChi(calledTile: TileId, suitTiles: readonly TileId[]): number | null {
  const directIndex = suitTiles.indexOf(calledTile);
  if (directIndex >= 0) {
    return directIndex;
  }
  const redIndex = RED_TILE_RANK_INDEX[calledTile];
  if (redIndex === undefined) {
    return null;
  }
  return redIndex;
}

function concealedHasTile(concealed: readonly TileId[], tile: TileId): boolean {
  return concealed.includes(tile);
}

function removeOneTileCopy(concealed: TileId[], tile: TileId): void {
  const index = concealed.indexOf(tile);
  if (index < 0) {
    throw new Error('chi pair tile missing from concealed hand');
  }
  concealed.splice(index, 1);
}

/** Distinct hand pairs that complete a chi with `calledTile`, in low-high pair order. */
export function getChiCallPairsFromConcealed(
  concealed: readonly TileId[],
  calledTile: TileId,
): readonly (readonly [TileId, TileId])[] {
  const pairs: (readonly [TileId, TileId])[] = [];
  const seenPairKeys = new Set<string>();
  for (const suitTiles of NUMBERED_SUIT_TILES) {
    const calledIndex = getRankIndexForChi(calledTile, suitTiles);
    if (calledIndex === null) {
      continue;
    }
    const neighborPatterns: readonly (readonly [number, number])[] = [
      [calledIndex - 2, calledIndex - 1],
      [calledIndex - 1, calledIndex + 1],
      [calledIndex + 1, calledIndex + 2],
    ];
    for (const [leftIndex, rightIndex] of neighborPatterns) {
      if (leftIndex < 0 || rightIndex >= suitTiles.length) {
        continue;
      }
      const leftTile = suitTiles[leftIndex]!;
      const rightTile = suitTiles[rightIndex]!;
      if (!concealedHasTile(concealed, leftTile) || !concealedHasTile(concealed, rightTile)) {
        continue;
      }
      const pairKey = `${leftTile}\0${rightTile}`;
      if (seenPairKeys.has(pairKey)) {
        continue;
      }
      seenPairKeys.add(pairKey);
      pairs.push([leftTile, rightTile]);
    }
  }
  return pairs;
}

export type OrderedChiMeldTiles = {
  readonly tiles: readonly [TileId, TileId, TileId];
  /** Index within {@link tiles} of the tile actually taken from the discard. */
  readonly calledTileIndex: number;
};

export function getOrderedChiMeldTiles(
  calledTile: TileId,
  pair: readonly [TileId, TileId],
): OrderedChiMeldTiles {
  for (const suitTiles of NUMBERED_SUIT_TILES) {
    const indices = [
      getRankIndexForChi(pair[0], suitTiles),
      getRankIndexForChi(calledTile, suitTiles),
      getRankIndexForChi(pair[1], suitTiles),
    ];
    if (indices.every((index) => index !== null)) {
      const entries: {
        readonly index: number;
        readonly tile: TileId;
        readonly isCalled: boolean;
      }[] = [
        { index: indices[0]!, tile: pair[0], isCalled: false },
        { index: indices[1]!, tile: calledTile, isCalled: true },
        { index: indices[2]!, tile: pair[1], isCalled: false },
      ].sort((left, right) => left.index - right.index);
      return {
        tiles: [entries[0]!.tile, entries[1]!.tile, entries[2]!.tile],
        calledTileIndex: entries.findIndex((entry) => entry.isCalled),
      };
    }
  }
  throw new Error('chi meld tiles are not in one numbered suit');
}

export function removeTilesFromConcealed(concealed: TileId[], tiles: readonly TileId[]): void {
  for (const tile of tiles) {
    removeOneTileCopy(concealed, tile);
  }
}

export function countTileInConcealed(concealed: readonly TileId[], tile: TileId): number {
  let count = 0;
  for (const entry of concealed) {
    if (entry === tile) {
      count += 1;
    }
  }
  return count;
}
