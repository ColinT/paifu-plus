import { DoraScheme, type DoraSchemeId } from '../riichi/dora-scheme.js';

/** Ladder preset scoring options (authoritative for detectors, dora, limits). */
export interface LadderScoringOptions {
  readonly kuitan: boolean;
  readonly kiriageMangan: boolean;
  readonly countAkaDora: boolean;
  readonly doraScheme: DoraSchemeId;
}

export const ladderScoringOptions: LadderScoringOptions = {
  kuitan: true,
  kiriageMangan: true,
  countAkaDora: true,
  doraScheme: DoraScheme.FourPlayerStandard,
};
