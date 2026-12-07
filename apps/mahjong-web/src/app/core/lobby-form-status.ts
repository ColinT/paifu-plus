export enum LobbyFormStatusKind {
  Idle = 'idle',
  Error = 'error',
}

export type LobbyFormStatus =
  | { readonly kind: LobbyFormStatusKind.Idle }
  | { readonly kind: LobbyFormStatusKind.Error; readonly message: string };

export const idleLobbyFormStatus = (): LobbyFormStatus => ({
  kind: LobbyFormStatusKind.Idle,
});
