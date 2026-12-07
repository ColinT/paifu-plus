import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { MatchTileset } from './match-tileset.js';
import type { ChiitoitsuModeId } from './scoring/chiitoitsu.js';
import type { MeldRulesPolicy } from './meld-rules-policy.js';
import type { ScoringShapePolicy } from './scoring-shape-policy.js';
import type { WinScoringPolicy } from './scoring/win-scoring-policy.js';
import type { YakuScoringPolicy } from './scoring/yaku-scoring-policy.js';
import type { MatchEnginePolicy } from './match-log/match-engine-policy.js';
import type { MatchPaymentsPolicy } from './scoring/match-payments-policy.js';
import type { FuScoringPolicy } from './scoring/fu-scoring-policy.js';

/** Selected preset for one match (metadata + policy hooks — behavior lives in `@paifu/rulesets`). */
export interface RiichiRuleset {
  readonly id: string;
  readonly tileset: MatchTileset;
  /** Seats required to start (e.g. 4 for four-player East). */
  readonly seatCount: number;
  readonly startingScore: number;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  /** Used when initializing {@link KyokuState.chiitoitsuMode}. */
  readonly chiitoitsuMode?: ChiitoitsuModeId;
  readonly yakuScoring: YakuScoringPolicy;
  readonly fuScoring: FuScoringPolicy;
  readonly winScoring: WinScoringPolicy;
  readonly meldRules: MeldRulesPolicy;
  readonly scoringShape: ScoringShapePolicy;
  readonly matchPayments: MatchPaymentsPolicy;
  readonly matchEngine: MatchEnginePolicy;
}
