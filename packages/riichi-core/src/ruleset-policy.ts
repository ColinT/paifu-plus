/**
 * Pluggable ruleset behavior. Concrete rules (Mahjong Soul, house rules) implement this.
 */

import { ExhaustiveDrawDeclarationMode, HandEndKind } from '@paifu/game-protocol';
import type { KyokuState } from './kyoku-state.js';
import type { HandEndSummary, LegalAction, PlayerAction } from './actions.js';
import type { SeatIndex } from './seat.js';
import type { TileCode } from './tiles.js';
import type { Rules, YakuScoringPolicy } from './scoring/types.js';

export interface RiichiRulesetPolicy {
  readonly id: string;
  readonly displayName: string;
  readonly startingScore: number;
  readonly redFiveTiles: readonly TileCode[];
  /** Clients auto-send declare actions when automatic; otherwise show declare UI. */
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;

  /** Full tile multiset for one kyoku (pre-shuffle; includes dead-wall tiles). */
  buildTileset(): readonly TileCode[];

  /** Han/fu/yaku table flags (Mahjong Soul vs house rules). */
  scoringRules(): Rules;

  /** Which yaku checkers run for a hand and how many han each awards. */
  yakuScoring(): YakuScoringPolicy;

  createSeededRandom(seed: string): () => number;

  /** Score transfer for a winning hand (authoritative server-side). */
  scoreWin(
    state: KyokuState,
    winner: SeatIndex,
    kind: HandEndKind.Tsumo | HandEndKind.Ron,
    losingSeat: SeatIndex | null,
    winningTile: TileCode,
  ): HandEndSummary;

  /** Exhaustive draw scoring after all seats have declared tenpai or noten. */
  scoreExhaustiveDraw(
    state: KyokuState,
    tenpaiFlags: readonly [boolean, boolean, boolean, boolean],
  ): HandEndSummary;

  /** Optional override when declared status may differ from detected tenpai (house rules). */
  validateExhaustiveDrawDeclaration?(
    state: KyokuState,
    seat: SeatIndex,
    declaredTenpai: boolean,
  ): string | null;

  /** Filter or extend legal actions after core engine rules. */
  refineLegalActions(state: KyokuState, seat: SeatIndex, actions: LegalAction[]): LegalAction[];

  /** Validate an action beyond shape checks. */
  validateAction?(state: KyokuState, seat: SeatIndex, action: PlayerAction): string | null;
}

export interface RulesetRegistry {
  get(rulesetId: string): RiichiRulesetPolicy | null;
  list(): { id: string; displayName: string }[];
}
