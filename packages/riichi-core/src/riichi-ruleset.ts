import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { DoraSchemeId } from './dora.js';
import type { MatchTileset } from './match-tileset.js';
import type { Rules } from './scoring/types.js';
import type { MeldRulesPolicy } from './meld-rules-policy.js';
import type { ScoringShapePolicy } from './scoring-shape-policy.js';
import type { WinScoringPolicy } from './scoring/win-scoring-policy.js';
import type { YakuScoringPolicy } from './scoring/yaku-scoring-policy.js';

/** Selected rule options for one match (data only — no behavior). */
export interface RiichiRuleset {
  readonly id: string;
  readonly tileset: MatchTileset;
  readonly doraScheme: DoraSchemeId;
  readonly startingScore: number;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly scoring: Rules;
  /** Han tables plus hand-shape and situational (full-kyoku) yaku checkers. */
  readonly yakuScoring: YakuScoringPolicy;
  /** Win valuation: limits (kiriage, yakuman multiples), {@link WinScoringPolicy.scoreWin}. */
  readonly winScoring: WinScoringPolicy;
  /** Chi / pon / kan legality and tile matching for open melds. */
  readonly meldRules: MeldRulesPolicy;
  /** Sequence / flush / chi geometry for decomposition and yaku. */
  readonly scoringShape: ScoringShapePolicy;
}
