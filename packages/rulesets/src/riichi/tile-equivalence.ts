import { TileId } from '@paifu/tiles';

/**
 * Tiles that count as the same triplet/kan value, explicitly enumerated rather than derived by
 * rank. Only the three numbered red fives have a second option — everything else (including
 * honors and every other number) only ever matches itself. Shared by pon and kan detection,
 * since both ask "how many copies of this tile's value does the hand hold".
 */
const TILE_EQUIVALENT_OPTIONS: readonly (readonly TileId[])[] = [
  [TileId.Man5, TileId.Man5Red],
  [TileId.Pin5, TileId.Pin5Red],
  [TileId.Sou5, TileId.Sou5Red],
];

export function getTileEquivalentOptions(tile: TileId): readonly TileId[] {
  return TILE_EQUIVALENT_OPTIONS.find((options) => options.includes(tile)) ?? [tile];
}
