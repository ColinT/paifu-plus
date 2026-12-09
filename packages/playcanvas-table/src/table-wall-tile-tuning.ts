/** Wall-only defaults; not derived from hand-tile back / discard pond colors. */
const DEFAULT_WALL_SIDE_CARAMEL_COLOR = {
  red: 0.7812,
  green: 0.6552,
  blue: 0.3192,
} as const;

const DEFAULT_WALL_SIDE_TOP_COLOR = {
  red: 0.776,
  green: 0.76,
  blue: 0.72,
} as const;

const DEFAULT_WALL_TOP_FACE_COLOR = {
  red: 0.97,
  green: 0.95,
  blue: 0.9,
} as const;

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

export function createDefaultWallTileTuning(): WallTileTuningValues {
  return {
    [WallTileTuningKey.UnlitEmissiveIntensity]: 1.3,
    [WallTileTuningKey.SideCaramelRed]: DEFAULT_WALL_SIDE_CARAMEL_COLOR.red,
    [WallTileTuningKey.SideCaramelGreen]: DEFAULT_WALL_SIDE_CARAMEL_COLOR.green,
    [WallTileTuningKey.SideCaramelBlue]: DEFAULT_WALL_SIDE_CARAMEL_COLOR.blue,
    [WallTileTuningKey.SideTopRed]: DEFAULT_WALL_SIDE_TOP_COLOR.red,
    [WallTileTuningKey.SideTopGreen]: DEFAULT_WALL_SIDE_TOP_COLOR.green,
    [WallTileTuningKey.SideTopBlue]: DEFAULT_WALL_SIDE_TOP_COLOR.blue,
    [WallTileTuningKey.TopRed]: DEFAULT_WALL_TOP_FACE_COLOR.red,
    [WallTileTuningKey.TopGreen]: DEFAULT_WALL_TOP_FACE_COLOR.green,
    [WallTileTuningKey.TopBlue]: DEFAULT_WALL_TOP_FACE_COLOR.blue,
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
