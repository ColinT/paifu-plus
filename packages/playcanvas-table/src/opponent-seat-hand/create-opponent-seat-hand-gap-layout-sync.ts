import type { OriginalSeat } from '@paifu/game-protocol';
import type { Observable, Subscription } from 'rxjs';
import { OpponentTedashiGapPhase } from './opponent-seat-hand-layout.js';
import {
  OpponentTedashiGapPhaseChangeKind,
  type OpponentTedashiGapPhaseChange,
} from './opponent-tedashi-gap-phase-change.js';
import type { TableSeatView } from '../table-view-model.js';

export type OpponentSeatHandGapLayoutSync = {
  readonly isGapCollapseInProgressForSeat: (originalSeat: OriginalSeat) => boolean;
  readonly clearSeatTracking: (originalSeat: OriginalSeat) => void;
  readonly setLastOpponentSeatView: (seat: TableSeatView) => void;
  readonly setLastNormalHandSize: (normalHandSize: number) => void;
  readonly destroy: () => void;
};

export function createOpponentSeatHandGapLayoutSync(options: {
  readonly gapPhaseChanges$: Observable<OpponentTedashiGapPhaseChange>;
  readonly refreshSeatHandTransforms: (seat: TableSeatView, normalHandSize: number) => void;
}): OpponentSeatHandGapLayoutSync {
  let lastNormalHandSize: number | null = null;
  const lastOpponentSeatByOriginal = new Map<OriginalSeat, TableSeatView>();
  const opponentSeatsInGapCollapse = new Set<OriginalSeat>();

  const subscription: Subscription = options.gapPhaseChanges$.subscribe((change) => {
    switch (change.kind) {
      case OpponentTedashiGapPhaseChangeKind.Phase:
        if (change.phase === OpponentTedashiGapPhase.Collapse) {
          opponentSeatsInGapCollapse.add(change.originalSeat);
          return;
        }
        if (change.phase === OpponentTedashiGapPhase.Hold) {
          opponentSeatsInGapCollapse.delete(change.originalSeat);
          const holdSeat = lastOpponentSeatByOriginal.get(change.originalSeat);
          if (holdSeat !== undefined && lastNormalHandSize !== null) {
            options.refreshSeatHandTransforms(holdSeat, lastNormalHandSize);
          }
        }
        return;
      case OpponentTedashiGapPhaseChangeKind.Cleared: {
        opponentSeatsInGapCollapse.delete(change.originalSeat);
        const clearedSeat = lastOpponentSeatByOriginal.get(change.originalSeat);
        if (clearedSeat !== undefined && lastNormalHandSize !== null) {
          options.refreshSeatHandTransforms(clearedSeat, lastNormalHandSize);
        }
        return;
      }
      default: {
        const exhaustive: never = change;
        return exhaustive;
      }
    }
  });

  return {
    isGapCollapseInProgressForSeat: (originalSeat) =>
      opponentSeatsInGapCollapse.has(originalSeat),
    clearSeatTracking: (originalSeat) => {
      lastOpponentSeatByOriginal.delete(originalSeat);
      opponentSeatsInGapCollapse.delete(originalSeat);
    },
    setLastOpponentSeatView: (seat) => {
      lastOpponentSeatByOriginal.set(seat.originalSeat, seat);
    },
    setLastNormalHandSize: (normalHandSize) => {
      lastNormalHandSize = normalHandSize;
    },
    destroy: () => {
      subscription.unsubscribe();
      lastOpponentSeatByOriginal.clear();
      opponentSeatsInGapCollapse.clear();
    },
  };
}