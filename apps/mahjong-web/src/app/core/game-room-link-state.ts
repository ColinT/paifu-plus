import {
  getSentenceCaseUserMessage,
  type MatchSnapshot,
  type RoomStateServerMessage,
} from '@paifu/game-protocol';

export enum RoomLinkKind {
  Unlinked = 'unlinked',
  Linked = 'linked',
  Kicked = 'kicked',
}

export enum UnlinkedOutcomeKind {
  Clear = 'clear',
  Error = 'error',
}

export type UnlinkedOutcome =
  | { readonly kind: UnlinkedOutcomeKind.Clear }
  | { readonly kind: UnlinkedOutcomeKind.Error; readonly message: string };

export enum HandViewKind {
  Hidden = 'hidden',
  Shown = 'shown',
}

export type HandViewState =
  | { readonly kind: HandViewKind.Hidden }
  | { readonly kind: HandViewKind.Shown; readonly snapshot: MatchSnapshot };

export type RoomLinkState =
  | { readonly kind: RoomLinkKind.Unlinked; readonly outcome: UnlinkedOutcome }
  | {
      readonly kind: RoomLinkKind.Linked;
      readonly room: RoomStateServerMessage;
      readonly hand: HandViewState;
    }
  | { readonly kind: RoomLinkKind.Kicked; readonly reason: string };

export function unlinkedRoomLink(): RoomLinkState {
  return {
    kind: RoomLinkKind.Unlinked,
    outcome: { kind: UnlinkedOutcomeKind.Clear },
  };
}

export function getUnlinkedErrorMessage(state: RoomLinkState): string | undefined {
  if (state.kind !== RoomLinkKind.Unlinked) return undefined;
  if (state.outcome.kind !== UnlinkedOutcomeKind.Error) return undefined;
  return getSentenceCaseUserMessage(state.outcome.message);
}

export function getLinkedRoomId(state: RoomLinkState): string | undefined {
  return state.kind === RoomLinkKind.Linked ? state.room.roomId : undefined;
}
