/** Matches {@link @paifu/riichi-core} `ScoreLimitKind` (paifu-plus does not depend on the workspace package). */
export enum ScoreLimitKind {
  Mangan = 'mangan',
  HalfMangan = 'half_mangan',
  DoubleMangan = 'double_mangan',
  TripleMangan = 'triple_mangan',
  CountedYakuman = 'counted_yakuman',
  Yakuman = 'yakuman',
  DoubleYakuman = 'double_yakuman',
  TripleYakuman = 'triple_yakuman',
}

export function formatScoreLimitKindJa(kind: ScoreLimitKind, yakumanCount = 1): string {
  switch (kind) {
    case ScoreLimitKind.Mangan:
      return '満貫';
    case ScoreLimitKind.HalfMangan:
      return '跳満';
    case ScoreLimitKind.DoubleMangan:
      return '倍満';
    case ScoreLimitKind.TripleMangan:
      return '三倍満';
    case ScoreLimitKind.CountedYakuman:
      return '数え役満';
    case ScoreLimitKind.Yakuman:
      if (yakumanCount <= 1) return '役満';
      return `${yakumanCount}倍役満`;
    case ScoreLimitKind.DoubleYakuman:
      return '2倍役満';
    case ScoreLimitKind.TripleYakuman:
      return '3倍役満';
    default: {
      const _exhaustive: never = kind;
      return String(_exhaustive);
    }
  }
}
