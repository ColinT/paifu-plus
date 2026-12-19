import { TileId } from '@paifu/tiles';

export enum NumberedSuit {
  Man = 'man',
  Pin = 'pin',
  Sou = 'sou',
}

const MAN_SUIT_CANONICAL_TILE_IDS: readonly TileId[] = [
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

const PIN_SUIT_CANONICAL_TILE_IDS: readonly TileId[] = [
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

const SOU_SUIT_CANONICAL_TILE_IDS: readonly TileId[] = [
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

export function getNumberedSuitsInOrder(): readonly NumberedSuit[] {
  return [NumberedSuit.Man, NumberedSuit.Pin, NumberedSuit.Sou];
}

export function getCanonicalTileIdsForNumberedSuit(suit: NumberedSuit): readonly TileId[] {
  switch (suit) {
    case NumberedSuit.Man:
      return MAN_SUIT_CANONICAL_TILE_IDS;
    case NumberedSuit.Pin:
      return PIN_SUIT_CANONICAL_TILE_IDS;
    case NumberedSuit.Sou:
      return SOU_SUIT_CANONICAL_TILE_IDS;
  }
}

export function isCanonicalTileIdInNumberedSuit(
  canonicalTileId: TileId,
  suit: NumberedSuit,
): boolean {
  return getCanonicalTileIdsForNumberedSuit(suit).includes(canonicalTileId);
}
