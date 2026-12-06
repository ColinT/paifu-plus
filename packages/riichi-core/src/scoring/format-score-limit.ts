import { ScoreLimitKind } from './score-limit-kind.js';

export function formatScoreLimitKind(kind: ScoreLimitKind, yakumanCount = 1): string {
  switch (kind) {
    case ScoreLimitKind.Mangan:
      return 'Mangan';
    case ScoreLimitKind.HalfMangan:
      return 'Half Mangan';
    case ScoreLimitKind.DoubleMangan:
      return 'Double Mangan';
    case ScoreLimitKind.TripleMangan:
      return 'Triple Mangan';
    case ScoreLimitKind.CountedYakuman:
      return 'Counted Yakuman';
    case ScoreLimitKind.Yakuman:
      if (yakumanCount <= 1) return 'Yakuman';
      if (yakumanCount === 2) return 'Double Yakuman';
      if (yakumanCount === 3) return 'Triple Yakuman';
      return `${yakumanCount}x Yakuman`;
    case ScoreLimitKind.DoubleYakuman:
      return 'Double Yakuman';
    case ScoreLimitKind.TripleYakuman:
      return 'Triple Yakuman';
    default: {
      const _exhaustive: never = kind;
      return String(_exhaustive);
    }
  }
}
