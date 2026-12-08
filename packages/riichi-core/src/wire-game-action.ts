import { DiscardSource, GameActionKind, type GameAction } from '@paifu/game-protocol';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-id.js';

/** Engine discard/claim actions with resolved {@link TileId}. */
export type TileGameAction =
  | { readonly kind: GameActionKind.Discard; readonly tile: TileId; readonly source: DiscardSource }
  | { readonly kind: GameActionKind.Riichi; readonly tile: TileId; readonly source: DiscardSource }
  | { readonly kind: GameActionKind.Tsumo }
  | { readonly kind: GameActionKind.Ron }
  | { readonly kind: GameActionKind.Pass }
  | { readonly kind: GameActionKind.Pon }
  | { readonly kind: GameActionKind.Chi; readonly tiles: readonly [TileId, TileId] }
  | { readonly kind: GameActionKind.Ankan; readonly tile: TileId }
  | { readonly kind: GameActionKind.Daiminkan }
  | { readonly kind: GameActionKind.Kakan; readonly tile: TileId }
  | { readonly kind: GameActionKind.DeclareTenpai }
  | { readonly kind: GameActionKind.DeclareNoten }
  | { readonly kind: GameActionKind.Kyuushu };

export function gameActionFromWire(catalog: TileCatalog, action: GameAction): TileGameAction {
  switch (action.kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return {
        kind: action.kind,
        tile: catalog.resolveTileId(action.tile),
        source: action.source,
      };
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return { kind: action.kind, tile: catalog.resolveTileId(action.tile) };
    case GameActionKind.Chi:
      return {
        kind: action.kind,
        tiles: [catalog.resolveTileId(action.tiles[0]), catalog.resolveTileId(action.tiles[1])],
      };
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
    case GameActionKind.Pon:
    case GameActionKind.Daiminkan:
    case GameActionKind.DeclareTenpai:
    case GameActionKind.DeclareNoten:
    case GameActionKind.Kyuushu:
      return { kind: action.kind };
  }
}

export function tileGameActionToGameAction(action: TileGameAction): GameAction {
  switch (action.kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return { kind: action.kind, tile: action.tile, source: action.source };
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return { kind: action.kind, tile: action.tile };
    case GameActionKind.Chi:
      return { kind: action.kind, tiles: [action.tiles[0], action.tiles[1]] };
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
    case GameActionKind.Pon:
    case GameActionKind.Daiminkan:
    case GameActionKind.DeclareTenpai:
    case GameActionKind.DeclareNoten:
    case GameActionKind.Kyuushu:
      return { kind: action.kind };
  }
}
