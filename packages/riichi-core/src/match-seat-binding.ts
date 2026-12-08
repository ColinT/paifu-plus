import type { OriginalSeat } from './seats/original-seat.js';

export enum MatchSeatBindingKind {
  Vacant = 'vacant',
  Bound = 'bound',
}

export type MatchSeatBinding =
  | { readonly kind: MatchSeatBindingKind.Vacant; readonly originalSeat: OriginalSeat }
  | {
      readonly kind: MatchSeatBindingKind.Bound;
      readonly originalSeat: OriginalSeat;
      readonly playerId: string;
      readonly displayName: string;
    };
