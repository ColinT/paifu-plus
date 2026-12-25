import type { ChiSequenceTriple } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';

/** One chi sequence as three canonical agari tile ids (low–high rank). */
export type DrawDiscardChiSequenceTriple = ChiSequenceTriple;

/** Every numbered-suit chi sequence for draw/discard demo (canonical fives, no red variant). */
export const DRAW_DISCARD_CHI_SEQUENCE_TRIPLES: readonly DrawDiscardChiSequenceTriple[] = [
  [TileId.Man1, TileId.Man2, TileId.Man3],
  [TileId.Man2, TileId.Man3, TileId.Man4],
  [TileId.Man3, TileId.Man4, TileId.Man5],
  [TileId.Man4, TileId.Man5, TileId.Man6],
  [TileId.Man5, TileId.Man6, TileId.Man7],
  [TileId.Man6, TileId.Man7, TileId.Man8],
  [TileId.Man7, TileId.Man8, TileId.Man9],
  [TileId.Pin1, TileId.Pin2, TileId.Pin3],
  [TileId.Pin2, TileId.Pin3, TileId.Pin4],
  [TileId.Pin3, TileId.Pin4, TileId.Pin5],
  [TileId.Pin4, TileId.Pin5, TileId.Pin6],
  [TileId.Pin5, TileId.Pin6, TileId.Pin7],
  [TileId.Pin6, TileId.Pin7, TileId.Pin8],
  [TileId.Pin7, TileId.Pin8, TileId.Pin9],
  [TileId.Sou1, TileId.Sou2, TileId.Sou3],
  [TileId.Sou2, TileId.Sou3, TileId.Sou4],
  [TileId.Sou3, TileId.Sou4, TileId.Sou5],
  [TileId.Sou4, TileId.Sou5, TileId.Sou6],
  [TileId.Sou5, TileId.Sou6, TileId.Sou7],
  [TileId.Sou6, TileId.Sou7, TileId.Sou8],
  [TileId.Sou7, TileId.Sou8, TileId.Sou9],
];
