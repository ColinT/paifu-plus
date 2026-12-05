/**
 * Pluggable ruleset behavior. Concrete rules (Mahjong Soul, house rules) implement this.
 */

import { HandEndKind } from '@paifu/game-protocol';
import type { KyokuState } from './kyoku-state.js';
import type { HandEndSummary, LegalAction, PlayerAction } from './actions.js';
import type { SeatIndex } from './seat.js';
import type { TileCode } from './tiles.js';
import type { Rules } from './scoring/types.js';

export interface RiichiRulesetPolicy {
  readonly id: string;
  readonly displayName: string;
  readonly startingScore: number;
  readonly redFiveTiles: readonly TileCode[];

  /** Full tile multiset for one kyoku (pre-shuffle; includes dead-wall tiles). */
  buildTileset(): readonly TileCode[];

  /** Han/fu/yaku table flags (Mahjong Soul vs house rules). */
  scoringRules(): Rules;

  createSeededRandom(seed: string): () => number;

  /** Score transfer for a winning hand (authoritative server-side). */
  scoreWin(
    state: KyokuState,
    winner: SeatIndex,
    kind: HandEndKind.Tsumo | HandEndKind.Ron,
    losingSeat: SeatIndex | null,
    winningTile: TileCode,
  ): HandEndSummary;

  /** Exhaustive draw (optional tenpai payments — MS standard). */
  scoreExhaustiveDraw(state: KyokuState): HandEndSummary;

  /** Filter or extend legal actions after core engine rules. */
  refineLegalActions(state: KyokuState, seat: SeatIndex, actions: LegalAction[]): LegalAction[];

  /** Validate an action beyond shape checks. */
  validateAction?(state: KyokuState, seat: SeatIndex, action: PlayerAction): string | null;
}

export interface RulesetRegistry {
  get(rulesetId: string): RiichiRulesetPolicy | null;
  list(): { id: string; displayName: string }[];
}
