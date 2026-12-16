import type { Vec3 } from 'playcanvas';
import type { OriginalSeat } from '@paifu/game-protocol';

/** Pond discard animation: fly a tile from this seat-local position into the river. */
export type OpponentDiscardFlyIn = {
  readonly originalSeat: OriginalSeat;
  readonly discardIndex: number;
  readonly fromLocalPosition: Vec3;
};

export enum OpponentDiscardFlyInCreationKind {
  NotApplicable = 'not_applicable',
  Created = 'created',
}

export type OpponentDiscardFlyInCreation =
  | { readonly kind: OpponentDiscardFlyInCreationKind.NotApplicable }
  | {
      readonly kind: OpponentDiscardFlyInCreationKind.Created;
      readonly flyIn: OpponentDiscardFlyIn;
    };
