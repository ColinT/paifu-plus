import { ExhaustiveDrawDeclarationStatus, KyokuTurnPhase } from '@paifu/game-protocol';
import type { ChiitoitsuModeId } from './chiitoitsu-mode.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from '@paifu/tiles';
import type { KyokuPlayers } from './kyoku-players.js';
import { ORIGINAL_SEATS_COMPASS_ORDER, OriginalSeat } from './seats/original-seat.js';
import type { HandEndSummary } from './hand-end-summary.js';
import type { LatestDiscardOrCallLocation } from '@paifu/game-protocol';
import type { ClaimWindowKind } from './claim-window-kind.js';
import type { DiceRoll } from './dice-roll.js';
import type { RulesetSpecialWallSlots, Wall } from './wall.js';
import type { TileGameAction } from './wire-game-action.js';

export type KyokuLastDiscard = {
  readonly tileId: TileId;
  readonly seat: OriginalSeat;
};

/** Per-seat tenpai / noten during exhaustive draw; every seat starts {@link ExhaustiveDrawDeclarationStatus.Pending}. */
export type ExhaustiveDrawProgress = {
  readonly orderStartOriginalSeat: OriginalSeat;
  readonly declarations: Readonly<Record<OriginalSeat, ExhaustiveDrawDeclarationStatus>>;
};

/** Fields shared across every {@link KyokuTurnPhase}. */
export type KyokuStateShared = {
  readonly tileCatalog: TileCatalog;
  readonly chiitoitsuMode: ChiitoitsuModeId;
  /** Absolute round index: 0=E1, 1=E2, … 4=S1, … */
  round: number;
  honba: number;
  riichiSticks: number;
  dealerOriginalSeat: OriginalSeat;
  diceRoll: DiceRoll;
  players: KyokuPlayers;
  wall: Wall;
  deadWallTileIds: TileId[];
  /**
   * Frozen at deal: ruleset slot id → perimeter `stackIndex` + `positionInStack`. Empty when the
   * ruleset defines no special wall slots (e.g. no fourteen-tile dead wall).
   */
  rulesetSpecialWallSlots: RulesetSpecialWallSlots;
  doraIndicatorTileIds: TileId[];
  /** Server / replay only until riichi win exposes ura on the wire (not in {@link toKyoku} today). */
  uraIndicatorTileIds: TileId[];
  /** Seats that passed on the current claim window (reset after resolution). */
  claimPasses: Set<OriginalSeat>;
  /** Non-pass responses on the current claim window (ron / open meld), before resolution. */
  claimWindowCalls: Map<OriginalSeat, TileGameAction>;
  pendingClaims: OriginalSeat[];
  /** Seat that declared riichi on the current turn (cleared on turn advance). */
  riichiDeclaredThisTurnOriginalSeat: OriginalSeat | null;
  /** Seat with live ippatsu after riichi declare; `null` when voided. */
  ippatsuEligibleOriginalSeat: OriginalSeat | null;
};

export type KyokuState =
  | (KyokuStateShared & { phase: KyokuTurnPhase.Waiting })
  | (KyokuStateShared & {
      phase: KyokuTurnPhase.Draw;
      turnOriginalSeat: OriginalSeat;
      /** `null` only before the very first discard of the hand. */
      latestDiscardOrCall: LatestDiscardOrCallLocation | null;
    })
  | (KyokuStateShared & {
      phase: KyokuTurnPhase.Discard;
      turnOriginalSeat: OriginalSeat;
      /** `null` only before the very first discard of the hand. */
      latestDiscardOrCall: LatestDiscardOrCallLocation | null;
    })
  | (KyokuStateShared & {
      phase: KyokuTurnPhase.ClaimWindow;
      lastDiscard: KyokuLastDiscard;
      claimWindowKind: ClaimWindowKind;
    })
  | (KyokuStateShared & {
      phase: KyokuTurnPhase.ExhaustiveDraw;
      turnOriginalSeat: OriginalSeat;
      exhaustiveDraw: ExhaustiveDrawProgress;
    })
  | (KyokuStateShared & { phase: KyokuTurnPhase.Ended; handEnd: HandEndSummary });

export function kyokuStateSharedFields(state: KyokuState): KyokuStateShared {
  return {
    tileCatalog: state.tileCatalog,
    chiitoitsuMode: state.chiitoitsuMode,
    round: state.round,
    honba: state.honba,
    riichiSticks: state.riichiSticks,
    dealerOriginalSeat: state.dealerOriginalSeat,
    diceRoll: state.diceRoll,
    players: state.players,
    wall: state.wall,
    deadWallTileIds: state.deadWallTileIds,
    rulesetSpecialWallSlots: state.rulesetSpecialWallSlots,
    doraIndicatorTileIds: state.doraIndicatorTileIds,
    uraIndicatorTileIds: state.uraIndicatorTileIds,
    claimPasses: state.claimPasses,
    claimWindowCalls: state.claimWindowCalls,
    pendingClaims: state.pendingClaims,
    riichiDeclaredThisTurnOriginalSeat: state.riichiDeclaredThisTurnOriginalSeat,
    ippatsuEligibleOriginalSeat: state.ippatsuEligibleOriginalSeat,
  };
}

export function createPendingExhaustiveDrawDeclarations(): Record<
  OriginalSeat,
  ExhaustiveDrawDeclarationStatus
> {
  return {
    [OriginalSeat.East]: ExhaustiveDrawDeclarationStatus.Pending,
    [OriginalSeat.South]: ExhaustiveDrawDeclarationStatus.Pending,
    [OriginalSeat.West]: ExhaustiveDrawDeclarationStatus.Pending,
    [OriginalSeat.North]: ExhaustiveDrawDeclarationStatus.Pending,
  };
}

export function roundWindSeat(round: number): OriginalSeat {
  return ORIGINAL_SEATS_COMPASS_ORDER[round % ORIGINAL_SEATS_COMPASS_ORDER.length]!;
}
