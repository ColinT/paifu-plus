import { HandEndKind, type HandEnd } from '@paifu/game-protocol';
import { HandEndOverlayPaginationKind } from './hand-end-overlay-pagination-kind.js';

export type HandEndOverlayPaginationState =
  | { readonly kind: HandEndOverlayPaginationKind.Hidden }
  | {
      readonly kind: HandEndOverlayPaginationKind.Paginating;
      readonly resetKey: string;
      readonly stepIndex: number;
    };

export function createHiddenHandEndOverlayPagination(): HandEndOverlayPaginationState {
  return { kind: HandEndOverlayPaginationKind.Hidden };
}

export function getHandEndOverlayResetKey(handEnd: HandEnd): string {
  if (handEnd.kind === HandEndKind.Ryuukyoku) {
    return `ryuukyoku:${handEnd.tenpaiSeats.join(',')}`;
  }
  if (handEnd.kind === HandEndKind.Tsumo) {
    return `tsumo:${handEnd.winner}`;
  }
  const extra = handEnd.additionalRonWinners?.map((entry) => entry.winner).join(',') ?? '';
  return `ron:${handEnd.loser}:${handEnd.winner}:${extra}`;
}

/**
 * Resolves effective overlay pagination from wire/session identity (`sessionResetKey`)
 * and user-driven {@link HandEndOverlayPaginationState}. When the session key changes,
 * pagination returns to step 0 without effects.
 */
export function getHandEndOverlayPaginationState(
  sessionResetKey: string | undefined,
  userPagination: HandEndOverlayPaginationState,
): HandEndOverlayPaginationState {
  if (sessionResetKey === undefined) {
    return createHiddenHandEndOverlayPagination();
  }
  if (
    userPagination.kind !== HandEndOverlayPaginationKind.Paginating ||
    userPagination.resetKey !== sessionResetKey
  ) {
    return {
      kind: HandEndOverlayPaginationKind.Paginating,
      resetKey: sessionResetKey,
      stepIndex: 0,
    };
  }
  return userPagination;
}

export function getHandEndOverlayUserPaginationAfterAdvance(
  sessionResetKey: string,
  userPagination: HandEndOverlayPaginationState,
): HandEndOverlayPaginationState {
  const effective = getHandEndOverlayPaginationState(sessionResetKey, userPagination);
  if (effective.kind === HandEndOverlayPaginationKind.Hidden) {
    throw new Error('cannot advance hand-end overlay pagination while hidden');
  }
  return {
    kind: HandEndOverlayPaginationKind.Paginating,
    resetKey: sessionResetKey,
    stepIndex: effective.stepIndex + 1,
  };
}

export function getHandEndOverlayStepIndexFromPagination(
  pagination: HandEndOverlayPaginationState,
): number {
  if (pagination.kind === HandEndOverlayPaginationKind.Hidden) {
    return 0;
  }
  return pagination.stepIndex;
}
