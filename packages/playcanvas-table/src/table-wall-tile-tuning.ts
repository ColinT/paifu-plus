import { HAND_TILE_BACK_COLOR, HAND_TILE_TOP_CREAM_COLOR } from './hand-tile-materials.js';
import {
  DISCARD_TILE_SIDE_CARAMEL_COLOR_GAIN,
  DISCARD_TILE_SIDE_CREAM_COLOR_GAIN,
} from './tile-dimensions.js';

export enum WallTileTuningKey {
  UnlitEmissiveIntensity = 'unlitEmissiveIntensity',
  TopCreamRed = 'topCreamRed',
  TopCreamGreen = 'topCreamGreen',
  TopCreamBlue = 'topCreamBlue',
  TopFaceTintRed = 'topFaceTintRed',
  TopFaceTintGreen = 'topFaceTintGreen',
  TopFaceTintBlue = 'topFaceTintBlue',
  SideCaramelGain = 'sideCaramelGain',
  SideCreamGain = 'sideCreamGain',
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
  { key: WallTileTuningKey.TopCreamRed, label: 'Top cream red', min: 0, max: 1, step: 0.01 },
  { key: WallTileTuningKey.TopCreamGreen, label: 'Top cream green', min: 0, max: 1, step: 0.01 },
  { key: WallTileTuningKey.TopCreamBlue, label: 'Top cream blue', min: 0, max: 1, step: 0.01 },
  {
    key: WallTileTuningKey.TopFaceTintRed,
    label: 'Top face tint red',
    min: 0,
    max: 1.5,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.TopFaceTintGreen,
    label: 'Top face tint green',
    min: 0,
    max: 1.5,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.TopFaceTintBlue,
    label: 'Top face tint blue',
    min: 0,
    max: 1.5,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.SideCaramelGain,
    label: 'Side caramel gain',
    min: 0,
    max: 1.5,
    step: 0.01,
  },
  { key: WallTileTuningKey.SideCreamGain, label: 'Side cream gain', min: 0, max: 1.5, step: 0.01 },
];

export function createDefaultWallTileTuning(): WallTileTuningValues {
  return {
    [WallTileTuningKey.UnlitEmissiveIntensity]: 0.8,
    [WallTileTuningKey.TopCreamRed]: HAND_TILE_TOP_CREAM_COLOR.r,
    [WallTileTuningKey.TopCreamGreen]: HAND_TILE_TOP_CREAM_COLOR.g,
    [WallTileTuningKey.TopCreamBlue]: HAND_TILE_TOP_CREAM_COLOR.b,
    [WallTileTuningKey.TopFaceTintRed]: 1,
    [WallTileTuningKey.TopFaceTintGreen]: 1,
    [WallTileTuningKey.TopFaceTintBlue]: 1,
    [WallTileTuningKey.SideCaramelGain]: DISCARD_TILE_SIDE_CARAMEL_COLOR_GAIN,
    [WallTileTuningKey.SideCreamGain]: DISCARD_TILE_SIDE_CREAM_COLOR_GAIN,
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
