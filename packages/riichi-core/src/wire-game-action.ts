import { DiscardSource, GameActionKind, type GameAction } from '@paifu/game-protocol';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from '@paifu/tiles';

/** Engine discard/claim actions with resolved {@link TileId}. */
export type TileGameAction =
  | {
      readonly kind: GameActionKind.Discard;
      readonly tileId: TileId;
      readonly source: DiscardSource;
    }
  | {
      readonly kind: GameActionKind.Riichi;
      readonly tileId: TileId;
      readonly source: DiscardSource;
    }
  | { readonly kind: GameActionKind.Tsumo }
  | { readonly kind: GameActionKind.Ron }
  | { readonly kind: GameActionKind.Pass }
  | { readonly kind: GameActionKind.Pon }
  | { readonly kind: GameActionKind.Chi; readonly tiles: readonly [TileId, TileId] }
  | { readonly kind: GameActionKind.Ankan; readonly tileId: TileId }
  | { readonly kind: GameActionKind.Daiminkan }
  | { readonly kind: GameActionKind.Kakan; readonly tileId: TileId }
  | { readonly kind: GameActionKind.DeclareTenpai }
  | { readonly kind: GameActionKind.DeclareNoten }
  | { readonly kind: GameActionKind.Kyuushu };

export function gameActionFromWire(catalog: TileCatalog, action: GameAction): TileGameAction {
  switch (action.kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return {
        kind: action.kind,
        tileId: catalog.resolveTileId(action.tileId),
        source: action.source,
      };
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return { kind: action.kind, tileId: catalog.resolveTileId(action.tileId) };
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
      return { kind: action.kind, tileId: action.tileId, source: action.source };
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return { kind: action.kind, tileId: action.tileId };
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
