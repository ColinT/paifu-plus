import { HONOR, identity34, type TileIdentity } from './tile-identity.js';

/** How indicator → dora identity successor is computed (yonma vs sanma, house rules). */
export const DoraScheme = {
  FourPlayerStandard: 'four-player-standard',
  /** Sanma uses a different wall and indicator semantics — not interchangeable with yonma. */
  ThreePlayerSanma: 'three-player-sanma',
} as const;

export type DoraSchemeId = (typeof DoraScheme)[keyof typeof DoraScheme];

/** 34-index of the tile revealed as dora for a given indicator identity. */
export function doraIdentity34FromIndicator(indicator: TileIdentity, scheme: DoraSchemeId): number {
  switch (scheme) {
    case DoraScheme.FourPlayerStandard:
      return fourPlayerStandardDoraSuccessor(identity34(indicator));
    case DoraScheme.ThreePlayerSanma:
      throw new Error('sanma dora is not implemented yet');
    default: {
      const _exhaustive: never = scheme;
      return _exhaustive;
    }
  }
}

function fourPlayerStandardDoraSuccessor(indicatorIndex: number): number {
  if (indicatorIndex >= HONOR) {
    const honorOffset = indicatorIndex - HONOR;
    if (honorOffset <= 3) return HONOR + ((honorOffset + 1) % 4);
    return HONOR + 4 + ((honorOffset - 4 + 1) % 3);
  }
  const suit = Math.floor(indicatorIndex / 9);
  const rank = indicatorIndex % 9;
  return suit * 9 + ((rank + 1) % 9);
}
