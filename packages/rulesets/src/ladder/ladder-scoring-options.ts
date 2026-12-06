import { DoraScheme, type DoraSchemeId } from '../riichi/dora-scheme.js';

/** Ladder preset scoring options (authoritative for detectors, dora, limits). */
export interface LadderScoringOptions {
  readonly kuitan: boolean;
  readonly kiriageMangan: boolean;
  readonly countAkaDora: boolean;
  readonly doraScheme: DoraSchemeId;
  /** Fu when the pair is both seat and round wind (same tile). Stacked +2+2 = 4; some tables use 2 once. */
  readonly doubleWindPairFu: 2 | 4;
}

export const ladderScoringOptions: LadderScoringOptions = {
  kuitan: true,
  kiriageMangan: true,
  countAkaDora: true,
  doraScheme: DoraScheme.FourPlayerStandard,
  doubleWindPairFu: 4,
};
