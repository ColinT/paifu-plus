/** Wall-only defaults; not derived from hand-tile back / discard pond colors. */
const DEFAULT_WALL_TOP_CARAMEL_COLOR = {
  red: 0.85,
  green: 0.7,
  blue: 0.3,
} as const;

const DEFAULT_WALL_SIDE_CARAMEL_COLOR = {
  red: 0.7812,
  green: 0.6552,
  blue: 0.3192,
} as const;

const DEFAULT_WALL_SIDE_CREAM_COLOR = {
  red: 0.776,
  green: 0.76,
  blue: 0.72,
} as const;

const DEFAULT_WALL_UNDERSIDE_FACE_COLOR = {
  red: 0.97,
  green: 0.95,
  blue: 0.9,
} as const;

export enum WallTileTuningKey {
  UnlitEmissiveIntensity = 'unlitEmissiveIntensity',
  TopCaramelRed = 'topCaramelRed',
  TopCaramelGreen = 'topCaramelGreen',
  TopCaramelBlue = 'topCaramelBlue',
  SideCaramelRed = 'sideCaramelRed',
  SideCaramelGreen = 'sideCaramelGreen',
  SideCaramelBlue = 'sideCaramelBlue',
  SideCreamRed = 'sideCreamRed',
  SideCreamGreen = 'sideCreamGreen',
  SideCreamBlue = 'sideCreamBlue',
  UndersideFaceRed = 'undersideFaceRed',
  UndersideFaceGreen = 'undersideFaceGreen',
  UndersideFaceBlue = 'undersideFaceBlue',
}

export type WallTileTuningValues = Record<WallTileTuningKey, number>;

export function createDefaultWallTileTuning(): WallTileTuningValues {
  return {
    [WallTileTuningKey.UnlitEmissiveIntensity]: 1.3,
    [WallTileTuningKey.TopCaramelRed]: DEFAULT_WALL_TOP_CARAMEL_COLOR.red,
    [WallTileTuningKey.TopCaramelGreen]: DEFAULT_WALL_TOP_CARAMEL_COLOR.green,
    [WallTileTuningKey.TopCaramelBlue]: DEFAULT_WALL_TOP_CARAMEL_COLOR.blue,
    [WallTileTuningKey.SideCaramelRed]: DEFAULT_WALL_SIDE_CARAMEL_COLOR.red,
    [WallTileTuningKey.SideCaramelGreen]: DEFAULT_WALL_SIDE_CARAMEL_COLOR.green,
    [WallTileTuningKey.SideCaramelBlue]: DEFAULT_WALL_SIDE_CARAMEL_COLOR.blue,
    [WallTileTuningKey.SideCreamRed]: DEFAULT_WALL_SIDE_CREAM_COLOR.red,
    [WallTileTuningKey.SideCreamGreen]: DEFAULT_WALL_SIDE_CREAM_COLOR.green,
    [WallTileTuningKey.SideCreamBlue]: DEFAULT_WALL_SIDE_CREAM_COLOR.blue,
    [WallTileTuningKey.UndersideFaceRed]: DEFAULT_WALL_UNDERSIDE_FACE_COLOR.red,
    [WallTileTuningKey.UndersideFaceGreen]: DEFAULT_WALL_UNDERSIDE_FACE_COLOR.green,
    [WallTileTuningKey.UndersideFaceBlue]: DEFAULT_WALL_UNDERSIDE_FACE_COLOR.blue,
  };
}

let wallTileTuningValues = createDefaultWallTileTuning();

export function getWallTileTuningValues(): WallTileTuningValues {
  return { ...wallTileTuningValues };
}

/** @internal test helper */
export function replaceWallTileTuningForTest(values: WallTileTuningValues): void {
  wallTileTuningValues = { ...values };
}
