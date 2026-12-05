import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { DoraSchemeId } from './dora.js';
import type { Rules, YakuScoringPolicy } from './scoring/types.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';

/** Selected rule options for one match (data only — no behavior). */
export interface RiichiRuleset {
  readonly id: string;
  readonly tileCatalog: TileCatalog;
  readonly redFiveTileIds: readonly TileId[];
  readonly doraScheme: DoraSchemeId;
  readonly startingScore: number;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly scoring: Rules;
  readonly yakuScoring: YakuScoringPolicy;
}
