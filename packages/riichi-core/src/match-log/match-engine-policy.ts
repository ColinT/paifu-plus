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

export type ApplyPlayerActionResult =
  | { readonly ok: true; readonly events: readonly KyokuEvent[] }
  | { readonly ok: false; readonly error: string };

/** Ruleset-owned match beat: discovery, per-action log append, projection. */
export interface MatchEnginePolicy {
  project(record: MatchRecord, ruleset: RiichiRuleset): KyokuState;
  /** Authoritative legal sets for every seat that may act (omit empty and pass-only auto seats). */
  legalTileActionsBySeat(
    record: MatchRecord,
    ruleset: RiichiRuleset,
  ): ReadonlyMap<OriginalSeat, readonly TileGameAction[]>;
  legalTileActions(
    record: MatchRecord,
    seat: OriginalSeat,
    ruleset: RiichiRuleset,
  ): readonly TileGameAction[];
  /** Validate one player message and return log event(s) to append (does not mutate `record`). */
  applyPlayerAction(
    record: MatchRecord,
    seat: OriginalSeat,
    action: TileGameAction,
    ruleset: RiichiRuleset,
  ): ApplyPlayerActionResult;
  /**
   * Pass-only seats that need not message the server (e.g. claim window pass).
   * Returns at most one synthetic pass per call; caller loops until null.
   */
  nextImplicitAction(record: MatchRecord, ruleset: RiichiRuleset): KyokuEvent | null;
  startMatch(params: StartMatchParams, ruleset: RiichiRuleset): StartMatchResult;
  endKyoku(
    record: MatchRecord,
    ruleset: RiichiRuleset,
  ): EndKyokuResult | { readonly error: string };
}
