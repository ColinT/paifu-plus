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
  if (left.kind === GameActionKind.Riichi && right.kind === GameActionKind.Riichi) {
    return left.tileId === right.tileId && left.source === right.source;
  }
  if (
    (left.kind === GameActionKind.Chi && right.kind === GameActionKind.Chi) ||
    (left.kind === GameActionKind.Pon && right.kind === GameActionKind.Pon)
  ) {
    return left.tileIds[0] === right.tileIds[0] && left.tileIds[1] === right.tileIds[1];
  }
  if (left.kind === GameActionKind.Daiminkan && right.kind === GameActionKind.Daiminkan) {
    return (
      left.tileIds[0] === right.tileIds[0] &&
      left.tileIds[1] === right.tileIds[1] &&
      left.tileIds[2] === right.tileIds[2]
    );
  }
  if (left.kind === GameActionKind.Ankan && right.kind === GameActionKind.Ankan) {
    return left.tileIds.every((tileId, index) => tileId === right.tileIds[index]);
  }
  if (left.kind === GameActionKind.Kakan && right.kind === GameActionKind.Kakan) {
    return left.tileId === right.tileId;
  }
  return true;
}
