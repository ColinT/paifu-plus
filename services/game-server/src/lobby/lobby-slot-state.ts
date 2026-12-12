import { LobbySlotKind } from './lobby-slot-kind.js';

export type SlotState =
  | { readonly kind: LobbySlotKind.Empty }
  | {
      readonly kind: LobbySlotKind.Human;
      readonly connectionId: string;
      readonly playerId: string;
      readonly displayName: string;
      readonly isReady: boolean;
    }
  | { readonly kind: LobbySlotKind.Cpu };
