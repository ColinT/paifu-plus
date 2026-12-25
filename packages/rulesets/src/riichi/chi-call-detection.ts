import { MeldedTileOrigin } from '@paifu/game-protocol';
import type { PlayerMeldedTile } from '@paifu/riichi-core';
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

/**
 * Every distinct tile id from `slotOptions` actually present in `concealed` — a slot can have
 * more than one option present (e.g. both the plain and red five), and each is a genuinely
 * distinct chi the player can choose between.
 */
function getConcealedTilesForSlot(
  concealed: readonly TileId[],
  slotOptions: ChiSequenceSlotOptions,
): readonly TileId[] {
  return slotOptions.filter((tile) => concealedHasTile(concealed, tile));
}

/** Stable key for two hand tiles that form a chi pair, independent of argument order. */
export function getChiCallHandPairKey(leftHandTileId: TileId, rightHandTileId: TileId): string {
  if (leftHandTileId < rightHandTileId) {
    return `${leftHandTileId}\0${rightHandTileId}`;
  }
  return `${rightHandTileId}\0${leftHandTileId}`;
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
    const leftTileOptions = getConcealedTilesForSlot(concealed, otherSlots[0]!);
    const rightTileOptions = getConcealedTilesForSlot(concealed, otherSlots[1]!);
    for (const leftTile of leftTileOptions) {
      for (const rightTile of rightTileOptions) {
        const pairKey = getChiCallHandPairKey(leftTile, rightTile);
        if (seenPairKeys.has(pairKey)) {
          continue;
        }
        seenPairKeys.add(pairKey);
        pairs.push([leftTile, rightTile]);
      }
    }
  }
  return pairs;
}

/**
 * Called tile placed at its natural rank position among `pair`, for rulesets that don't rotate.
 * `calledTile` is already tagged {@link MeldedTileOrigin.FromDiscard}; the two hand tiles are
 * tagged {@link MeldedTileOrigin.FromHand} in rank order around it.
 */
export function getRankOrderedChiMeldTiles(
  calledTile: PlayerMeldedTile,
  pair: readonly [TileId, TileId],
): readonly PlayerMeldedTile[] {
  const calledTileId = calledTile.tileId;
  const remainingTiles = new Set<TileId>([pair[0], pair[1], calledTileId]);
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
    return matchedTiles.map((tileId) =>
      tileId === calledTileId ? calledTile : { origin: MeldedTileOrigin.FromHand, tileId },
    );
  }
  throw new Error('chi meld tiles do not form a sequence');
}
