import type { OriginalSeat } from '@paifu/game-protocol';
import {
  OpponentTedashiGapPhase,
  type OpponentTedashiGapAnimation,
} from './opponent-seat-hand-tedashi-gap-layout.js';

export enum OpponentTedashiGapPhaseChangeKind {
  Phase = 'phase',
  Cleared = 'cleared',
}

export type OpponentTedashiGapPhaseChange =
  | {
      readonly kind: OpponentTedashiGapPhaseChangeKind.Phase;
      readonly originalSeat: OriginalSeat;
      readonly phase: OpponentTedashiGapPhase;
      readonly gapAnimation: OpponentTedashiGapAnimation;
    }
  | {
      readonly kind: OpponentTedashiGapPhaseChangeKind.Cleared;
      readonly originalSeat: OriginalSeat;
    };