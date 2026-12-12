import { GameActionKind, type GameAction } from '@paifu/game-protocol';

/**
 * Structural equality for two {@link GameAction} values of the same kind, comparing every field
 * that distinguishes otherwise-identical actions (e.g. the two chi tiles, or the tile targeted by
 * a kan). Used by rulesets to de-duplicate legal action lists and to validate a submitted action
 * against the ruleset-generated legal set — including future kan variants.
 */
export function isSameGameAction(left: GameAction, right: GameAction): boolean {
  if (left.kind !== right.kind) {
    return false;
  }
  switch (left.kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return (
        right.kind === left.kind && left.tileId === right.tileId && left.source === right.source
      );
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return right.kind === left.kind && left.tileId === right.tileId;
    case GameActionKind.Chi:
      return (
        right.kind === left.kind &&
        left.tiles[0] === right.tiles[0] &&
        left.tiles[1] === right.tiles[1]
      );
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
    case GameActionKind.Pon:
    case GameActionKind.Daiminkan:
    case GameActionKind.DeclareTenpai:
    case GameActionKind.DeclareNoten:
    case GameActionKind.Kyuushu:
      return true;
  }
}
