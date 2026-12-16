import {
  LatestDiscardOrCallLocationKind,
  MeldKind,
  type LatestDiscardOrCallLocation,
  type OriginalSeat,
} from '@paifu/game-protocol';
import type { Entity } from 'playcanvas';
import { TableOpenMeldTileOrientation, type TableSeatView } from './table-view-model.js';
import type { LatestDiscardIndicator } from './create-latest-discard-indicator.js';

/** Which pool slot the floating indicator currently marks. */
export enum LatestDiscardIndicatorAnchorKind {
  /** Sitting in the discarder's pond, uncalled. */
  Pond = 'pond',
  /** Claimed into an open meld; anchored to the called tile inside that seat's newest meld. */
  Meld = 'meld',
}

export type LatestDiscardIndicatorAnchor =
  | {
      readonly kind: LatestDiscardIndicatorAnchorKind.Pond;
      readonly originalSeat: OriginalSeat;
      readonly discardIndex: number;
    }
  | {
      readonly kind: LatestDiscardIndicatorAnchorKind.Meld;
      readonly originalSeat: OriginalSeat;
      readonly meldIndex: number;
      readonly tileIndex: number;
    };

/**
 * Resolves {@link TableViewModel.latestDiscardOrCall} to a concrete pool slot in the current
 * `seats`, purely from this one snapshot (no history across renders, so it stays correct even
 * when several turns are coalesced into one client update). `null` when there is no hint, the
 * hinted seat is unoccupied, or the hinted location has nothing to point at yet (e.g. the very
 * first turn of a hand, or a meld that has not reached this client yet).
 */
export function getLatestDiscardIndicatorAnchor(
  seats: readonly TableSeatView[],
  latestDiscardOrCall: LatestDiscardOrCallLocation | null,
): LatestDiscardIndicatorAnchor | null {
  if (latestDiscardOrCall === null) {
    return null;
  }
  const originalSeat = latestDiscardOrCall.seat;
  const seat = seats.find((candidate) => candidate.originalSeat === originalSeat);
  if (seat === undefined || !seat.isOccupied) {
    return null;
  }
  switch (latestDiscardOrCall.kind) {
    case LatestDiscardOrCallLocationKind.Pond: {
      if (seat.discards.length === 0) {
        return null;
      }
      return {
        kind: LatestDiscardIndicatorAnchorKind.Pond,
        originalSeat,
        discardIndex: seat.discards.length - 1,
      };
    }
    case LatestDiscardOrCallLocationKind.Meld: {
      const meldIndex = seat.openMelds.length - 1;
      const meld = seat.openMelds[meldIndex];
      if (meld === undefined) {
        return null;
      }
      if (latestDiscardOrCall.isKan && meld.kind !== MeldKind.Daiminkan) {
        return null;
      }
      const tileIndex = meld.tiles.findIndex(
        (tile) => tile.orientation === TableOpenMeldTileOrientation.CalledInPlane,
      );
      if (tileIndex < 0) {
        return null;
      }
      return { kind: LatestDiscardIndicatorAnchorKind.Meld, originalSeat, meldIndex, tileIndex };
    }
    default: {
      const _exhaustive: never = latestDiscardOrCall;
      throw new Error(`latestDiscardOrCall invariant: unknown kind ${String(_exhaustive)}`);
    }
  }
}

/**
 * Reparents the floating indicator onto whichever pool slot {@link anchor} points at (a discard
 * pond tile, or a called tile inside an open meld), and hides it when there is nothing to anchor
 * to. The two lookups stay separate because discard ponds and open melds are independent pool
 * modules — see {@link createTableDiscardPonds} and {@link createTableSeatOpenMelds}.
 */
export function setLatestDiscardIndicatorAnchor(
  indicator: LatestDiscardIndicator,
  anchor: LatestDiscardIndicatorAnchor | null,
  getDiscardPoolSlotEntity: (
    originalSeat: OriginalSeat,
    discardIndex: number,
  ) => Entity | undefined,
  getOpenMeldPoolSlotEntity: (
    originalSeat: OriginalSeat,
    meldIndex: number,
    tileIndex: number,
  ) => Entity | undefined,
): void {
  if (anchor === null) {
    indicator.entity.enabled = false;
    return;
  }
  let poolSlotEntity: Entity | undefined;
  if (anchor.kind === LatestDiscardIndicatorAnchorKind.Pond) {
    poolSlotEntity = getDiscardPoolSlotEntity(anchor.originalSeat, anchor.discardIndex);
  } else {
    poolSlotEntity = getOpenMeldPoolSlotEntity(
      anchor.originalSeat,
      anchor.meldIndex,
      anchor.tileIndex,
    );
  }
  if (poolSlotEntity === undefined) {
    indicator.entity.enabled = false;
    return;
  }
  poolSlotEntity.addChild(indicator.entity);
  indicator.entity.enabled = true;
}
