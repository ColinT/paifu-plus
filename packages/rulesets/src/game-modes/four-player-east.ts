import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type {
  ChiitoitsuModeId,
  MatchEnginePolicy,
  MatchPaymentsPolicy,
  MatchTileset,
  MeldRulesPolicy,
  RiichiRuleset,
  ScoringShapePolicy,
  WinScoringPolicy,
  YakuScoringPolicy,
  FuScoringPolicy,
} from '@paifu/riichi-core';

/**
 * Riichi mahjong match shape: four seats, East round progression (engine assumes this today).
 * A ruleset preset is a chosen bundle of {@link FourPlayerEastPickableOptions} (built-in or player-created).
 */
export const FourPlayerEastGameModeId = 'four-player-east' as const;

/** Pickable fields when building a preset under {@link FourPlayerEastGameModeId}. */
export interface FourPlayerEastPickableOptions {
  readonly tileset: MatchTileset;
  readonly startingScore: number;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly chiitoitsuMode?: ChiitoitsuModeId;
  readonly yakuScoring: YakuScoringPolicy;
  readonly fuScoring: FuScoringPolicy;
  readonly meldRules: MeldRulesPolicy;
  readonly scoringShape: ScoringShapePolicy;
  readonly winScoring: WinScoringPolicy;
  readonly matchPayments: MatchPaymentsPolicy;
  readonly matchEngine?: MatchEnginePolicy;
}

export function fourPlayerEastRuleset(
  id: string,
  options: FourPlayerEastPickableOptions,
): RiichiRuleset {
  return { id, ...options };
}
