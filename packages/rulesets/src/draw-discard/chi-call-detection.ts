import { TileId } from '@paifu/tiles';

/** A chi sequence's slot: the tile id(s) that can fill it (the rank-5 slot also accepts red). */
type ChiSequenceSlotOptions = readonly TileId[];

/** One of the 21 possible three-tile chi sequences, low-to-high rank, explicitly enumerated. */
type ChiSequence = readonly [
  ChiSequenceSlotOptions,
  ChiSequenceSlotOptions,
  ChiSequenceSlotOptions,
];

/**
 * Every chi sequence a hand can ever form, written out explicitly rather than derived from rank
 * arithmetic. The rank-5 slot in each suit accepts either the plain five or the red five.
 */
const CHI_SEQUENCES: readonly ChiSequence[] = [
  [[TileId.Man1], [TileId.Man2], [TileId.Man3]],
  [[TileId.Man2], [TileId.Man3], [TileId.Man4]],
  [[TileId.Man3], [TileId.Man4], [TileId.Man5, TileId.Man5Red]],
  [[TileId.Man4], [TileId.Man5, TileId.Man5Red], [TileId.Man6]],
  [[TileId.Man5, TileId.Man5Red], [TileId.Man6], [TileId.Man7]],
  [[TileId.Man6], [TileId.Man7], [TileId.Man8]],
  [[TileId.Man7], [TileId.Man8], [TileId.Man9]],
  [[TileId.Pin1], [TileId.Pin2], [TileId.Pin3]],
  [[TileId.Pin2], [TileId.Pin3], [TileId.Pin4]],
  [[TileId.Pin3], [TileId.Pin4], [TileId.Pin5, TileId.Pin5Red]],
  [[TileId.Pin4], [TileId.Pin5, TileId.Pin5Red], [TileId.Pin6]],
  [[TileId.Pin5, TileId.Pin5Red], [TileId.Pin6], [TileId.Pin7]],
  [[TileId.Pin6], [TileId.Pin7], [TileId.Pin8]],
  [[TileId.Pin7], [TileId.Pin8], [TileId.Pin9]],
  [[TileId.Sou1], [TileId.Sou2], [TileId.Sou3]],
  [[TileId.Sou2], [TileId.Sou3], [TileId.Sou4]],
  [[TileId.Sou3], [TileId.Sou4], [TileId.Sou5, TileId.Sou5Red]],
  [[TileId.Sou4], [TileId.Sou5, TileId.Sou5Red], [TileId.Sou6]],
  [[TileId.Sou5, TileId.Sou5Red], [TileId.Sou6], [TileId.Sou7]],
  [[TileId.Sou6], [TileId.Sou7], [TileId.Sou8]],
  [[TileId.Sou7], [TileId.Sou8], [TileId.Sou9]],
];

function concealedHasTile(concealed: readonly TileId[], tile: TileId): boolean {
  return concealed.includes(tile);
}

/** Which tile from `slotOptions` is actually present in `concealed`, or `null` if none are. */
function getConcealedTileForSlot(
  concealed: readonly TileId[],
  slotOptions: ChiSequenceSlotOptions,
): TileId | null {
  return slotOptions.find((tile) => concealedHasTile(concealed, tile)) ?? null;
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
  for (const sequence of CHI_SEQUENCES) {
    const calledSlotIndex = sequence.findIndex((slotOptions) => slotOptions.includes(calledTile));
    if (calledSlotIndex < 0) {
      continue;
    }
    const otherSlots = sequence.filter((_slotOptions, index) => index !== calledSlotIndex);
    const leftTile = getConcealedTileForSlot(concealed, otherSlots[0]!);
    const rightTile = getConcealedTileForSlot(concealed, otherSlots[1]!);
    if (leftTile === null || rightTile === null) {
      continue;
    }
    const pairKey = `${leftTile}\0${rightTile}`;
    if (seenPairKeys.has(pairKey)) {
      continue;
    }
    seenPairKeys.add(pairKey);
    pairs.push([leftTile, rightTile]);
  }
  return pairs;
}

export type OrderedChiMeldTiles = {
  readonly tiles: readonly [TileId, TileId, TileId];
  /** Index within {@link tiles} of the tile actually taken from the discard. */
  readonly calledTileIndex: number;
};

/**
 * Places `calledTile` at `calledTileSlotIndex` (chosen by the discarder's seat relative to the
 * caller — see `getCalledTileSlotIndexForSeatRelation`) and fills the remaining two slots with
 * `pair`, which {@link getChiCallPairsFromConcealed} already returns in low-high rank order.
 */
export function getOrderedChiMeldTiles(
  calledTile: TileId,
  pair: readonly [TileId, TileId],
  calledTileSlotIndex: number,
): OrderedChiMeldTiles {
  const otherTilesInRankOrder = [pair[0], pair[1]];
  const tiles: TileId[] = [];
  let otherTileIndex = 0;
  for (let slotIndex = 0; slotIndex < 3; slotIndex += 1) {
    if (slotIndex === calledTileSlotIndex) {
      tiles.push(calledTile);
    } else {
      tiles.push(otherTilesInRankOrder[otherTileIndex]!);
      otherTileIndex += 1;
    }
  }
  return {
    tiles: [tiles[0]!, tiles[1]!, tiles[2]!],
    calledTileIndex: calledTileSlotIndex,
  };
}

/** Called tile placed at its natural rank position among `pair`, for rulesets that don't rotate. */
export function getRankOrderedChiMeldTiles(
  calledTile: TileId,
  pair: readonly [TileId, TileId],
): OrderedChiMeldTiles {
  const remainingTiles = new Set<TileId>([pair[0], pair[1], calledTile]);
  for (const sequence of CHI_SEQUENCES) {
    const matchedTiles: TileId[] = [];
    for (const slotOptions of sequence) {
      const matchedTile = slotOptions.find((tile) => remainingTiles.has(tile));
      if (matchedTile === undefined) {
        break;
      }
      matchedTiles.push(matchedTile);
    }
    if (matchedTiles.length !== 3) {
      continue;
    }
    return {
      tiles: [matchedTiles[0]!, matchedTiles[1]!, matchedTiles[2]!],
      calledTileIndex: matchedTiles.indexOf(calledTile),
    };
  }
  throw new Error('chi meld tiles do not form a sequence');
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
