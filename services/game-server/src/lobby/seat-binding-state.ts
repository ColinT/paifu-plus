import type { OriginalSeat } from '@paifu/riichi-core';

export enum SeatBindingKind {
  Vacant = 'vacant',
  Bound = 'bound',
}

export type SeatBindingState =
  | { readonly kind: SeatBindingKind.Vacant }
  | {
      readonly kind: SeatBindingKind.Bound;
      readonly originalSeat: OriginalSeat;
      readonly playerId: string;
      readonly displayName: string;
    };

export function toSnapshotSeatBindings(
  bindings: readonly SeatBindingState[],
): ({ originalSeat: OriginalSeat; playerId: string; displayName: string } | null)[] {
  return bindings.map((binding) =>
    binding.kind === SeatBindingKind.Bound
      ? {
          originalSeat: binding.originalSeat,
          playerId: binding.playerId,
          displayName: binding.displayName,
        }
      : null,
  );
}
