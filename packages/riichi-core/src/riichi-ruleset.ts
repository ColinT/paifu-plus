import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { Rules, YakuScoringPolicy } from './scoring/types.js';
import type { TileCode } from './tiles.js';

/** Selected rule options for one match (data only — no behavior). */
export interface RiichiRuleset {
  readonly id: string;
  readonly startingScore: number;
  readonly redFiveTiles: readonly TileCode[];
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly scoring: Rules;
  readonly yakuScoring: YakuScoringPolicy;
}
