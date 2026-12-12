import { GameActionKind, type GameAction } from '@paifu/game-protocol';
import { TileCatalog } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';

/** One tile in a claim action's preview shape, in left-to-right display order. */
export type ClaimActionPreviewTile = {
  readonly tileId: TileId;
  /** The tile that was discarded and is being called — gets the discard indicator overlay. */
  readonly isCalledTile: boolean;
};

/**
 * The resulting open meld's tile shape for a Pon or Chi claim action, so the claim popup can
 * show tile images instead of text. `calledTileId` is the discard this claim window is for
 * ({@link Kyoku.lastDiscard} while `phase` is {@link KyokuTurnPhase.ClaimWindow}). Returns an
 * empty array for {@link GameActionKind.Pass} — callers show a non-tile icon for that instead.
 */
export function getClaimActionPreviewTiles(
  action: GameAction,
  calledTileId: TileId,
  tileCatalog: TileCatalog,
): readonly ClaimActionPreviewTile[] {
  switch (action.kind) {
    case GameActionKind.Pon:
      return [
        { tileId: calledTileId, isCalledTile: false },
        { tileId: calledTileId, isCalledTile: true },
        { tileId: calledTileId, isCalledTile: false },
      ];
    case GameActionKind.Chi: {
      const tiles = [...action.tiles, calledTileId].sort((left, right) =>
        tileCatalog.compare(left, right),
      );
      return tiles.map((tileId) => ({ tileId, isCalledTile: tileId === calledTileId }));
    }
    default:
      return [];
  }
}
