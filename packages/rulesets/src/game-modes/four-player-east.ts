import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { RiichiRuleset, Rules, TileCode, YakuScoringPolicy } from '@paifu/riichi-core';

/** Match shape: four seats, East round progression (engine assumes this today). */
export const FourPlayerEastGameModeId = 'four-player-east' as const;

/** Options a host may pick when composing a ruleset under this game mode. */
export interface FourPlayerEastPickableOptions {
  readonly startingScore: number;
  readonly redFiveTiles: readonly TileCode[];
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
