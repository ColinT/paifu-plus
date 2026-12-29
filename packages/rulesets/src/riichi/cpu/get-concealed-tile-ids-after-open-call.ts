import { GameActionKind } from '@paifu/game-protocol';
import type { TileGameAction, TileId } from '@paifu/riichi-core';

export function getConcealedTileIdsAfterOpenCall(
  concealedTileIds: readonly TileId[],
  action:
    | Extract<TileGameAction, { kind: GameActionKind.Pon }>
    | Extract<TileGameAction, { kind: GameActionKind.Chi }>
    | Extract<TileGameAction, { kind: GameActionKind.Daiminkan }>,
): readonly TileId[] {
  const result = [...concealedTileIds];
  for (const tileId of action.tileIds) {
    const index = result.indexOf(tileId);
    if (index >= 0) {
      result.splice(index, 1);
    }
  }
  return result;
}
