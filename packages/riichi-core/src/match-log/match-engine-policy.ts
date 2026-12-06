import type { RiichiRuleset } from '../riichi-ruleset.js';
import type { KyokuState } from '../kyoku-state.js';
import type { TileGameAction } from '../wire-game-action.js';
import type { OriginalSeat } from '../seats/original-seat.js';
import type { KyokuEvent } from './kyoku-event.js';
import type { MatchContext } from './match-context.js';
import type { MatchRecord } from './match-record.js';

export interface StartMatchParams {
  readonly seed: string;
  readonly startingScores: ReadonlyMap<OriginalSeat, number>;
}

export interface StartMatchResult {
  readonly record: MatchRecord;
  readonly events: readonly KyokuEvent[];
}

export interface EndKyokuResult {
  readonly match: MatchContext;
  readonly matchContinues: boolean;
  readonly nextKyokuEvents: readonly KyokuEvent[];
  readonly handEndEvents: readonly KyokuEvent[];
}

export interface MatchEnginePolicy {
  project(record: MatchRecord, ruleset: RiichiRuleset): KyokuState;
  legalTileActions(
    record: MatchRecord,
    seat: OriginalSeat,
    ruleset: RiichiRuleset,
  ): readonly TileGameAction[];
  /** Seats that must send a message before this beat can commit. */
  requiredResponders(record: MatchRecord, ruleset: RiichiRuleset): readonly OriginalSeat[];
  /** True when every {@link requiredResponders} seat has an entry in `partial`. */
  isBeatReady(
    record: MatchRecord,
    partial: ReadonlyMap<OriginalSeat, TileGameAction>,
    ruleset: RiichiRuleset,
  ): boolean;
  /** Add implicit pass for pass-only seats; validate required responses. */
  completeBeatResponses(
    record: MatchRecord,
    partial: ReadonlyMap<OriginalSeat, TileGameAction>,
    ruleset: RiichiRuleset,
  ): ReadonlyMap<OriginalSeat, TileGameAction> | { readonly error: string };
  resolveRound(
    record: MatchRecord,
    responses: ReadonlyMap<OriginalSeat, TileGameAction>,
    ruleset: RiichiRuleset,
  ): readonly KyokuEvent[] | { readonly error: string };
  startMatch(params: StartMatchParams, ruleset: RiichiRuleset): StartMatchResult;
  endKyoku(
    record: MatchRecord,
    ruleset: RiichiRuleset,
  ): EndKyokuResult | { readonly error: string };
}
