import { GameActionKind, type GameAction, type GameActionMeldTile } from '@paifu/game-protocol';

/** Same tile id multiset, ignoring derived flags — those follow deterministically from identity. */
function isSameMeldTileIdSet(
  left: readonly GameActionMeldTile[],
  right: readonly GameActionMeldTile[],
): boolean {
  if (left.length !== right.length) {
    return false;
  }
  const leftTileIds = left.map((tile) => tile.tileId).sort();
  const rightTileIds = right.map((tile) => tile.tileId).sort();
  return leftTileIds.every((tileId, index) => tileId === rightTileIds[index]);
}

/**
 * Structural equality for two {@link GameAction} values of the same kind, comparing every field
 * that distinguishes otherwise-identical actions (e.g. a chi's or pon's tiles, which one of
 * several matching combinations it chose). Used by the client to match a clicked wire action
 * against `snapshot.hand.legalActions`.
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
    case GameActionKind.Pon:
    case GameActionKind.Chi:
    case GameActionKind.Ankan:
    case GameActionKind.Daiminkan:
    case GameActionKind.Kakan:
      return right.kind === left.kind && isSameMeldTileIdSet(left.tiles, right.tiles);
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
    case GameActionKind.DeclareTenpai:
    case GameActionKind.DeclareNoten:
    case GameActionKind.Kyuushu:
      return true;
  }
}
