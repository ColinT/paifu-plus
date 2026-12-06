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
