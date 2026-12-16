import { TileId } from '@paifu/tiles';
import { describe, expect, it } from 'vitest';
import { HandTileSlotKind } from '../src/hand-tile-slot-kind.js';
import {
  getHandUiRowSlotZeroCenterPx,
  getHandUiSlotCenterPositionsPx,
  HAND_UI_SLOT_WIDTH_PX,
  HAND_UI_TILE_DISPLAY_WIDTH_PX,
} from '../src/hand-screen-ui-dimensions.js';
import { HAND_TSUMO_SLOT_GAP_UNITS, HAND_SLOT_PITCH_UNITS } from '../src/tile-dimensions.js';

const HAND_UI_TSUMO_GAP_PX =
  (HAND_TSUMO_SLOT_GAP_UNITS / HAND_SLOT_PITCH_UNITS) * HAND_UI_SLOT_WIDTH_PX;

function makeHandTile(slotKind: HandTileSlotKind) {
  return { tileId: TileId.Man1, slotKind };
}

describe('getHandUiSlotCenterPositionsPx', () => {
  it('separates the tsumo slot from the tile before it', () => {
    const normalHandSize = 13;
    const handTiles = Array.from({ length: 14 }, () => makeHandTile(HandTileSlotKind.Concealed));
    handTiles[13] = makeHandTile(HandTileSlotKind.Tsumo);
    const centers = getHandUiSlotCenterPositionsPx(handTiles, normalHandSize);
    const gapBetweenLastTwo =
      (centers[13] ?? 0) - (centers[12] ?? 0) - HAND_UI_TILE_DISPLAY_WIDTH_PX;
    expect(gapBetweenLastTwo).toBeGreaterThan(HAND_UI_TSUMO_GAP_PX * 0.9);
  });

  it('keeps slot 0 on the left anchor when the tsumo slot is present', () => {
    const normalHandSize = 13;
    const withoutTsumo = Array.from({ length: 13 }, () => makeHandTile(HandTileSlotKind.Concealed));
    const withTsumo = [...withoutTsumo, makeHandTile(HandTileSlotKind.Tsumo)];
    const withoutTsumoCenters = getHandUiSlotCenterPositionsPx(withoutTsumo, normalHandSize);
    const withTsumoCenters = getHandUiSlotCenterPositionsPx(withTsumo, normalHandSize);
    expect(withoutTsumoCenters[0]).toBe(getHandUiRowSlotZeroCenterPx(normalHandSize));
    expect(withTsumoCenters[0]).toBe(withoutTsumoCenters[0]);
  });

  it('keeps normal pitch between interior tiles and widens only before the tsumo slot', () => {
    const normalHandSize = 13;
    const handTiles = Array.from({ length: 14 }, () => makeHandTile(HandTileSlotKind.Concealed));
    handTiles[13] = makeHandTile(HandTileSlotKind.Tsumo);
    const centers = getHandUiSlotCenterPositionsPx(handTiles, normalHandSize);
    const interiorPitch = (centers[11] ?? 0) - (centers[10] ?? 0);
    const beforeTsumoPitch = (centers[12] ?? 0) - (centers[11] ?? 0);
    const tsumoPitch = (centers[13] ?? 0) - (centers[12] ?? 0);
    expect(beforeTsumoPitch - interiorPitch).toBeCloseTo(0, 5);
    expect(tsumoPitch).toBeGreaterThan(beforeTsumoPitch);
  });
});
