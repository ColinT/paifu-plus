import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { DoraSchemeId } from './dora.js';
import type { MatchTileset } from './match-tileset.js';
import type { Rules, YakuScoringPolicy } from './scoring/types.js';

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
}
