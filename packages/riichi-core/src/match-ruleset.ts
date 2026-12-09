import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { MatchEnginePolicy } from './match-log/match-engine-policy.js';
import type { MatchOpenCallPolicy } from './match-open-call-policy.js';
import type { MatchTileset } from './match-tileset.js';

/** Match preset for draw/discard and future full riichi (scoring hooks come in a follow-up PR). */
export interface MatchRuleset {
  readonly id: string;
  readonly tileset: MatchTileset;
  readonly seatCount: number;
  /**
   * Baseline concealed tile count for a full hand (e.g. 14 in four-player riichi, including the
   * separated draw / tsumo slot). Used for deals and default UI layout — not a cap after kan or kita.
   */
  readonly normalHandSize: number;
  /** Six-sided dice rolled to determine the wall break point (standard yonma riichi: 2). */
  readonly diceCount: number;
  readonly startingScore: number;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  /** When set, discards open a claim window with these call kinds and priority. */
  readonly openCallPolicy: MatchOpenCallPolicy | null;
  readonly matchEngine: MatchEnginePolicy;
}
