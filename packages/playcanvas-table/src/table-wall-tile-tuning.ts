import { HAND_TILE_BACK_COLOR, HAND_TILE_TOP_CREAM_COLOR } from './hand-tile-materials.js';
import { DISCARD_TILE_SIDE_CARAMEL_COLOR_GAIN } from './tile-dimensions.js';

export enum WallTileTuningKey {
  UnlitEmissiveIntensity = 'unlitEmissiveIntensity',
  SideCaramelRed = 'sideCaramelRed',
  SideCaramelGreen = 'sideCaramelGreen',
  SideCaramelBlue = 'sideCaramelBlue',
  TopRed = 'topRed',
  TopGreen = 'topGreen',
  TopBlue = 'topBlue',
  SideTopRed = 'sideTopRed',
  SideTopGreen = 'sideTopGreen',
  SideTopBlue = 'sideTopBlue',
}

export type WallTileTuningValues = Record<WallTileTuningKey, number>;

export type WallTileTuningSliderSpec = {
  readonly key: WallTileTuningKey;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

export const WALL_TILE_TUNING_SLIDER_SPECS: readonly WallTileTuningSliderSpec[] = [
  {
    key: WallTileTuningKey.UnlitEmissiveIntensity,
    label: 'Emissive intensity',
    min: 0,
    max: 2,
    step: 0.01,
  },
  { key: WallTileTuningKey.SideCaramelRed, label: 'Side caramel red', min: 0, max: 1, step: 0.01 },
  {
    key: WallTileTuningKey.SideCaramelGreen,
    label: 'Side caramel green',
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.SideCaramelBlue,
    label: 'Side caramel blue',
    min: 0,
    max: 1,
    step: 0.01,
  },
  { key: WallTileTuningKey.SideTopRed, label: 'Side top red', min: 0, max: 1, step: 0.01 },
  { key: WallTileTuningKey.SideTopGreen, label: 'Side top green', min: 0, max: 1, step: 0.01 },
  { key: WallTileTuningKey.SideTopBlue, label: 'Side top blue', min: 0, max: 1, step: 0.01 },
  { key: WallTileTuningKey.TopRed, label: 'Top face red', min: 0, max: 1, step: 0.01 },
  { key: WallTileTuningKey.TopGreen, label: 'Top face green', min: 0, max: 1, step: 0.01 },
  { key: WallTileTuningKey.TopBlue, label: 'Top face blue', min: 0, max: 1, step: 0.01 },
];

function getDefaultSideCaramelChannel(channel: 'r' | 'g' | 'b'): number {
  return HAND_TILE_BACK_COLOR[channel] * DISCARD_TILE_SIDE_CARAMEL_COLOR_GAIN;
}

function getDefaultSideTopChannel(channel: 'r' | 'g' | 'b'): number {
  return HAND_TILE_TOP_CREAM_COLOR[channel] * 0.8;
}

export function createDefaultWallTileTuning(): WallTileTuningValues {
  return {
    [WallTileTuningKey.UnlitEmissiveIntensity]: 1.3,
    [WallTileTuningKey.SideCaramelRed]: getDefaultSideCaramelChannel('r'),
    [WallTileTuningKey.SideCaramelGreen]: getDefaultSideCaramelChannel('g'),
    [WallTileTuningKey.SideCaramelBlue]: getDefaultSideCaramelChannel('b'),
    [WallTileTuningKey.SideTopRed]: getDefaultSideTopChannel('r'),
    [WallTileTuningKey.SideTopGreen]: getDefaultSideTopChannel('g'),
    [WallTileTuningKey.SideTopBlue]: getDefaultSideTopChannel('b'),
    [WallTileTuningKey.TopRed]: HAND_TILE_TOP_CREAM_COLOR.r,
    [WallTileTuningKey.TopGreen]: HAND_TILE_TOP_CREAM_COLOR.g,
    [WallTileTuningKey.TopBlue]: HAND_TILE_TOP_CREAM_COLOR.b,
  };
}

let wallTileTuningValues = createDefaultWallTileTuning();

export function getWallTileTuningValues(): WallTileTuningValues {
  return { ...wallTileTuningValues };
}

export function setWallTileTuningValues(
  patch: Partial<WallTileTuningValues>,
): WallTileTuningValues {
  wallTileTuningValues = { ...wallTileTuningValues, ...patch };
  return getWallTileTuningValues();
}

export function resetWallTileTuningValues(): WallTileTuningValues {
  wallTileTuningValues = createDefaultWallTileTuning();
  return getWallTileTuningValues();
}

/** @internal test helper */
export function replaceWallTileTuningForTest(values: WallTileTuningValues): void {
  wallTileTuningValues = { ...values };
}
