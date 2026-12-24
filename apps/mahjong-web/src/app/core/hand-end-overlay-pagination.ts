import type { HandEndOverlaySessionIdentity } from './hand-end-overlay-session-identity.js';
import { isSameHandEndOverlaySessionIdentity } from './hand-end-overlay-session-identity.js';
import { HandEndOverlayPaginationKind } from './hand-end-overlay-pagination-kind.js';

export type HandEndOverlayPaginationState =
  | { readonly kind: HandEndOverlayPaginationKind.Hidden }
  | {
      readonly kind: HandEndOverlayPaginationKind.Paginating;
      readonly sessionIdentity: HandEndOverlaySessionIdentity;
      readonly stepIndex: number;
    };

export function createHiddenHandEndOverlayPagination(): HandEndOverlayPaginationState {
  return { kind: HandEndOverlayPaginationKind.Hidden };
}

/**
 * Resolves effective overlay pagination from session identity and user-driven
 * {@link HandEndOverlayPaginationState}. When the session identity changes,
 * pagination returns to step 0 without effects.
 */
export function getHandEndOverlayPaginationState(
  sessionIdentity: HandEndOverlaySessionIdentity | undefined,
  userPagination: HandEndOverlayPaginationState,
): HandEndOverlayPaginationState {
  if (sessionIdentity === undefined) {
    return createHiddenHandEndOverlayPagination();
  }
  if (
    userPagination.kind !== HandEndOverlayPaginationKind.Paginating ||
    !isSameHandEndOverlaySessionIdentity(userPagination.sessionIdentity, sessionIdentity)
  ) {
    return {
      kind: HandEndOverlayPaginationKind.Paginating,
      sessionIdentity,
      stepIndex: 0,
    };
  }
  return userPagination;
}

export function getHandEndOverlayUserPaginationAfterAdvance(
  sessionIdentity: HandEndOverlaySessionIdentity,
  userPagination: HandEndOverlayPaginationState,
): HandEndOverlayPaginationState {
  const effective = getHandEndOverlayPaginationState(sessionIdentity, userPagination);
  if (effective.kind === HandEndOverlayPaginationKind.Hidden) {
    throw new Error('cannot advance hand-end overlay pagination while hidden');
  }
  return {
    kind: HandEndOverlayPaginationKind.Paginating,
    sessionIdentity,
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
