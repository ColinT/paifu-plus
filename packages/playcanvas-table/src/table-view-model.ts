import {
  MeldKind,
  type ConcealedTileWire,
  type LatestDiscardOrCallLocation,
  type OriginalSeat,
  type TileId,
  type WallRemainingSlotWire,
  type Wind,
} from '@paifu/game-protocol';
import { HandTileSlotKind } from './hand-tile-slot-kind.js';
import type { TableSeatConcealedSlot } from './table-seat-concealed-slot.js';

/** How a tile in an open meld is oriented on the table. */
export enum TableOpenMeldTileOrientation {
  /** Face-up on the felt, same pose as discard pond tiles. */
  FaceUp = 'faceUp',
  /** Same as {@link FaceUp} but rotated in-plane to mark the called discard. */
  CalledInPlane = 'calledInPlane',
}

/**
 * A tile is rendered face-down either by convention (ankan's two outer tiles) or because this
 * viewer genuinely doesn't know its identity (wire-hidden) — either way there's no `tileId` to
 * texture it with, only a blank face. A shown tile always has a real `tileId`.
 */
export type TableOpenMeldTile =
  | {
      readonly isFaceDown: true;
      readonly orientation: TableOpenMeldTileOrientation;
      /** Kakan's added (4th) tile — laid flat beside the called tile instead of in the row (no row slot of its own). */
      readonly isAddedBesideCalledTile: boolean;
    }
  | {
      readonly isFaceDown: false;
      readonly tileId: TileId;
      readonly orientation: TableOpenMeldTileOrientation;
      /** Whether this tile was a tsumogiri discard when it was called (same tint as a tsumogiri discard). */
      readonly isTsumogiri: boolean;
      readonly isAddedBesideCalledTile: boolean;
    };

export type TableOpenMeld = {
  readonly kind: MeldKind;
  readonly tiles: readonly TableOpenMeldTile[];
};

export type TableHandTile = {
  readonly tileId: TileId;
  readonly slotKind: HandTileSlotKind;
};

export { HandTileSlotKind };

export type TableDiscardPondTile = {
  readonly tileId: TileId;
  readonly isTsumogiri: boolean;
};

export type TableSeatView = {
  readonly originalSeat: OriginalSeat;
  readonly displayName: string;
  readonly score: number;
  readonly seatWind: Wind;
  readonly seatWindLabel: string;
  readonly isDealer: boolean;
  readonly isRiichi: boolean;
  readonly isOccupied: boolean;
  /** True for the viewer's own seat (self renders a 2D hand screen, not a 3D concealed row). */
  readonly isSelfSeat: boolean;
  readonly discards: readonly TableDiscardPondTile[];
  /** Opponent concealed slots for this viewer (empty for self; 3D row at the seat). */
  readonly concealedHand: readonly TableSeatConcealedSlot[];
  /** Face-up open melds beside the hand row (all seats, including self). */
  readonly openMelds: readonly TableOpenMeld[];
  /**
   * True when this seat is about to discard because it just won an open call, not because it
   * drew a tile — suppresses the tsumo gap / draw-in treatment on the last concealed slot.
   */
  readonly isAwaitingDiscardAfterCall: boolean;
};

export type { TableSeatConcealedSlot };

/** Six-sided dice rolled this hand to determine the wall break point. */
export type TableDiceRoll = {
  readonly values: readonly number[];
  readonly total: number;
};

export type TableCompassCenter = {
  /** Center title, e.g. round wind and hand index within the round. */
  readonly roundTitle: string;
  readonly riichiSticks: number;
  readonly wallRemaining: number;
  readonly diceRoll: TableDiceRoll;
};

/** Where the dice roll broke the combined wall ring. */
export type TableWallBreak = {
  readonly brokenOriginalSeat: OriginalSeat;
  readonly stackIndexFromPlayerRight: number;
};

/** Host-neutral snapshot for the 3D table (no Angular / WebSocket types). */
export type TableViewModel = {
  readonly revision: number;
  readonly phaseLabel: string;
  readonly opponentTedashiAnimationSeed: string;
  readonly legalDiscardTileIds: readonly TileId[];
  readonly selfOriginalSeat: OriginalSeat | null;
  readonly compassCenter: TableCompassCenter;
  readonly wallBreak: TableWallBreak;
  /** Ruleset baseline full-hand concealed count (not an upper bound after kan or kita). */
  readonly normalHandSize: number;
  readonly rulesetId: string;
  readonly tileCatalog: readonly TileId[];
  readonly handTiles: readonly TableHandTile[];
  readonly seats: readonly TableSeatView[];
  /** Where the single most recently discarded tile sits; see {@link getLatestDiscardOrCallLocationForKyoku}. */
  readonly latestDiscardOrCall: LatestDiscardOrCallLocation | null;
  /** Trailing dead-wall slots for 3D wall rendering (empty when ruleset has no dead wall). */
  readonly deadWallTiles: readonly ConcealedTileWire[];
  /** Face-up dora indicators (subset of dead wall; ura omitted until riichi win — see kernel). */
  readonly doraIndicatorTileIds: readonly TileId[];
  /** Kernel {@link Wall.orderedTiles} for table wall rendering (perimeter, dead flag, concealment). */
  readonly remainingWallSlots: readonly WallRemainingSlotWire[];
};
