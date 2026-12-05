import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type {
  DoraSchemeId,
  RiichiRuleset,
  Rules,
  TileCatalog,
  TileId,
  YakuScoringPolicy,
} from '@paifu/riichi-core';

/**
 * Riichi mahjong match shape: four seats, East round progression (engine assumes this today).
 * A ruleset preset is a chosen bundle of {@link FourPlayerEastPickableOptions} (built-in or player-created).
 */
export const FourPlayerEastGameModeId = 'four-player-east' as const;

/** Pickable fields when building a preset under {@link FourPlayerEastGameModeId}. */
export interface FourPlayerEastPickableOptions {
  readonly tileCatalog: TileCatalog;
  readonly redFiveTileIds: readonly TileId[];
  readonly doraScheme: DoraSchemeId;
  readonly startingScore: number;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly scoring: Rules;
  readonly yakuScoring: YakuScoringPolicy;
}

export function fourPlayerEastRuleset(
  id: string,
  options: FourPlayerEastPickableOptions,
): RiichiRuleset {
  return { id, ...options };
}
