import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import {
  HandTileExposure,
  isConcealedHandTileForFuAndAnkou,
  isMenzenHandTile,
} from '../src/draw-discard/agari/hand-tile.js';

describe('HandTileExposure semantics', () => {
  it('treats ron as menzen but open for fu and ankou', () => {
    const ronTile = { exposure: HandTileExposure.Ron, tileId: TileId.Man1 } as const;
    expect(isMenzenHandTile(ronTile)).toBe(true);
    expect(isConcealedHandTileForFuAndAnkou(ronTile)).toBe(false);
  });

  it('treats tsumo as menzen and concealed for fu and ankou', () => {
    const tsumoTile = { exposure: HandTileExposure.Tsumo, tileId: TileId.Man1 } as const;
    expect(isMenzenHandTile(tsumoTile)).toBe(true);
    expect(isConcealedHandTileForFuAndAnkou(tsumoTile)).toBe(true);
  });

  it('treats open meld as not menzen and open for fu', () => {
    const openTile = {
      exposure: HandTileExposure.Open,
      tileId: TileId.Man1,
      meldIndex: 0,
    } as const;
    expect(isMenzenHandTile(openTile)).toBe(false);
    expect(isConcealedHandTileForFuAndAnkou(openTile)).toBe(false);
  });
});
