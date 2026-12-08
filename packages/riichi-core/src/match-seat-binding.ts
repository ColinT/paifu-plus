import { OriginalSeat } from './seats/original-seat.js';

export enum MatchSeatBindingKind {
  Vacant = 'vacant',
  Bound = 'bound',
}

export type MatchSeatBinding =
  | { readonly kind: MatchSeatBindingKind.Vacant }
  | {
      readonly kind: MatchSeatBindingKind.Bound;
      readonly playerId: string;
      readonly displayName: string;
    };

/** One binding per compass {@link OriginalSeat}; vacant slots are explicit. */
export type MatchSeatBindings = Readonly<Record<OriginalSeat, MatchSeatBinding>>;

export function mapMatchSeatBindings(
  callback: (originalSeat: OriginalSeat, chairIndex: number) => MatchSeatBinding,
): MatchSeatBindings {
  return {
    [OriginalSeat.East]: callback(OriginalSeat.East, 0),
    [OriginalSeat.South]: callback(OriginalSeat.South, 1),
    [OriginalSeat.West]: callback(OriginalSeat.West, 2),
    [OriginalSeat.North]: callback(OriginalSeat.North, 3),
  };
}
