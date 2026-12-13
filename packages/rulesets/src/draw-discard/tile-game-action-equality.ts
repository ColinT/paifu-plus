import { GameActionKind } from '@paifu/game-protocol';
import type { TileGameAction } from '@paifu/riichi-core';

/**
 * Structural equality for two domain {@link TileGameAction}s of the same kind, comparing every
 * field that distinguishes otherwise-identical actions (e.g. the two chi tiles, or which of a
 * hand's matching pairs a pon uses). Shared by the self-turn engine and the claim-window replay
 * so both validate a submitted action against their own freshly computed legal set the same way.
 */
export function isSameTileGameAction(left: TileGameAction, right: TileGameAction): boolean {
  if (left.kind !== right.kind) {
    return false;
  }
  if (left.kind === GameActionKind.Discard && right.kind === GameActionKind.Discard) {
    return left.tileId === right.tileId && left.source === right.source;
  }
  if (
    (left.kind === GameActionKind.Chi && right.kind === GameActionKind.Chi) ||
    (left.kind === GameActionKind.Pon && right.kind === GameActionKind.Pon)
  ) {
    return left.tiles[0] === right.tiles[0] && left.tiles[1] === right.tiles[1];
  }
  if (left.kind === GameActionKind.Daiminkan && right.kind === GameActionKind.Daiminkan) {
    return (
      left.tiles[0] === right.tiles[0] &&
      left.tiles[1] === right.tiles[1] &&
      left.tiles[2] === right.tiles[2]
    );
  }
  if (left.kind === GameActionKind.Ankan && right.kind === GameActionKind.Ankan) {
    return left.tiles.every((tileId, index) => tileId === right.tiles[index]);
  }
  if (left.kind === GameActionKind.Kakan && right.kind === GameActionKind.Kakan) {
    return left.tileId === right.tileId;
  }
  return true;
}
