import type { SeatIndex } from '@paifu/riichi-core';

export enum SeatBindingKind {
  Vacant = 'vacant',
  Bound = 'bound',
}

export type SeatBindingState =
  | { readonly kind: SeatBindingKind.Vacant }
  | {
      readonly kind: SeatBindingKind.Bound;
      readonly seat: SeatIndex;
      readonly playerId: string;
      readonly displayName: string;
    };

export function toSnapshotSeatBindings(
  bindings: readonly SeatBindingState[],
): ({ seat: SeatIndex; playerId: string; displayName: string } | null)[] {
  return bindings.map((binding) =>
    binding.kind === SeatBindingKind.Bound
      ? {
          seat: binding.seat,
          playerId: binding.playerId,
          displayName: binding.displayName,
        }
      : null,
  );
}
