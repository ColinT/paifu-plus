import { describe, expect, it } from 'vitest';
import { TileId } from '@paifu/tiles';
import {
  HandTileExposure,
  isConcealedHandTileForFuAndAnkou,
  isOpenMeldHandTileExposure,
} from '../src/draw-discard/agari/hand-tile.js';

describe('HandTileExposure semantics', () => {
  it('treats ron as open for fu and ankou', () => {
    const ronTile = { exposure: HandTileExposure.Ron, tileId: TileId.Man1 } as const;
    expect(isOpenMeldHandTileExposure(ronTile.exposure)).toBe(false);
    expect(isConcealedHandTileForFuAndAnkou(ronTile)).toBe(false);
  });

  it('treats tsumo as concealed for fu and ankou', () => {
    const tsumoTile = { exposure: HandTileExposure.Tsumo, tileId: TileId.Man1 } as const;
    expect(isOpenMeldHandTileExposure(tsumoTile.exposure)).toBe(false);
    expect(isConcealedHandTileForFuAndAnkou(tsumoTile)).toBe(true);
  });

  it('treats open meld exposure as open for fu', () => {
    const openTile = {
      exposure: HandTileExposure.Open,
      tileId: TileId.Man1,
      meldIndex: 0,
    } as const;
    expect(isOpenMeldHandTileExposure(openTile.exposure)).toBe(true);
    expect(isConcealedHandTileForFuAndAnkou(openTile)).toBe(false);
  });
});
