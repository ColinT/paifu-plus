import { GameActionKind, RiichiInPlayDiscardMode, type GameAction } from '@paifu/game-protocol';

export function getAutoRiichiTsumogiriDiscardGameAction(
  legalActions: readonly GameAction[],
  riichiInPlayDiscardMode: RiichiInPlayDiscardMode,
  isSelfInRiichi: boolean,
): Extract<GameAction, { kind: GameActionKind.Discard }> | null {
  if (riichiInPlayDiscardMode !== RiichiInPlayDiscardMode.AutomaticTsumogiri) {
    return null;
  }
  if (!isSelfInRiichi) {
    return null;
  }
  if (legalActions.some((action) => action.kind === GameActionKind.Tsumo)) {
    return null;
  }
  const discardActions = legalActions.filter(
    (action): action is Extract<GameAction, { kind: GameActionKind.Discard }> =>
      action.kind === GameActionKind.Discard,
  );
  if (discardActions.length !== 1) {
    return null;
  }
  return discardActions[0] ?? null;
}
