import { GameActionKind, type GameAction } from '@paifu/game-protocol';

/**
 * `legalActions` can hold multiple distinct options of the same kind (e.g. two different Chi
 * pairs, or a Pon with vs. without revealing a concealed red five), so keying by `kind` alone
 * would make Angular's `@for` track collapse them. Meld-forming kinds append each tile's id.
 */
export function getClaimActionTrackKey(action: GameAction): string {
  if (
    action.kind === GameActionKind.Pon ||
    action.kind === GameActionKind.Chi ||
    action.kind === GameActionKind.Ankan ||
    action.kind === GameActionKind.Daiminkan ||
    action.kind === GameActionKind.Kakan
  ) {
    return `${action.kind}:${action.tiles.map((tile) => tile.tileId).join(':')}`;
  }
  return action.kind;
}
