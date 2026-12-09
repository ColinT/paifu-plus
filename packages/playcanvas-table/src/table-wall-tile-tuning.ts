/** Wall-only defaults; not derived from hand-tile back / discard pond colors. */
const DEFAULT_WALL_TOP_CARAMEL_COLOR = {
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

export enum WallTileTuningSliderSection {
  Emissive = 'emissive',
  TopCaramel = 'topCaramel',
  SideCream = 'sideCream',
  UndersideFace = 'undersideFace',
}

export enum WallTileTuningKey {
  UnlitEmissiveIntensity = 'unlitEmissiveIntensity',
  TopCaramelRed = 'topCaramelRed',
  TopCaramelGreen = 'topCaramelGreen',
  TopCaramelBlue = 'topCaramelBlue',
  SideCreamRed = 'sideCreamRed',
  SideCreamGreen = 'sideCreamGreen',
  SideCreamBlue = 'sideCreamBlue',
  UndersideFaceRed = 'undersideFaceRed',
  UndersideFaceGreen = 'undersideFaceGreen',
  UndersideFaceBlue = 'undersideFaceBlue',
}

export type WallTileTuningValues = Record<WallTileTuningKey, number>;

export type WallTileTuningSliderSpec = {
  readonly key: WallTileTuningKey;
  readonly label: string;
  readonly section: WallTileTuningSliderSection;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

export const WALL_TILE_TUNING_SLIDER_SECTION_ORDER: readonly WallTileTuningSliderSection[] = [
  WallTileTuningSliderSection.Emissive,
  WallTileTuningSliderSection.TopCaramel,
  WallTileTuningSliderSection.SideCream,
  WallTileTuningSliderSection.UndersideFace,
];

export const WALL_TILE_TUNING_SECTION_TITLE: Record<WallTileTuningSliderSection, string> = {
  [WallTileTuningSliderSection.Emissive]: 'Emissive',
  [WallTileTuningSliderSection.TopCaramel]: 'Top caramel (up-facing)',
  [WallTileTuningSliderSection.SideCream]: 'Side cream (visible sides)',
  [WallTileTuningSliderSection.UndersideFace]: 'Underside face (hidden)',
};

export const WALL_TILE_TUNING_SLIDER_SPECS: readonly WallTileTuningSliderSpec[] = [
  {
    key: WallTileTuningKey.UnlitEmissiveIntensity,
    label: 'Intensity',
    section: WallTileTuningSliderSection.Emissive,
    min: 0,
    max: 2,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.TopCaramelRed,
    label: 'Red',
    section: WallTileTuningSliderSection.TopCaramel,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.TopCaramelGreen,
    label: 'Green',
    section: WallTileTuningSliderSection.TopCaramel,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.TopCaramelBlue,
    label: 'Blue',
    section: WallTileTuningSliderSection.TopCaramel,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.SideCreamRed,
    label: 'Red',
    section: WallTileTuningSliderSection.SideCream,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.SideCreamGreen,
    label: 'Green',
    section: WallTileTuningSliderSection.SideCream,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.SideCreamBlue,
    label: 'Blue',
    section: WallTileTuningSliderSection.SideCream,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.UndersideFaceRed,
    label: 'Red',
    section: WallTileTuningSliderSection.UndersideFace,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.UndersideFaceGreen,
    label: 'Green',
    section: WallTileTuningSliderSection.UndersideFace,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.UndersideFaceBlue,
    label: 'Blue',
    section: WallTileTuningSliderSection.UndersideFace,
    min: 0,
    max: 1,
    step: 0.01,
  },
];

export function createDefaultWallTileTuning(): WallTileTuningValues {
  return {
    [WallTileTuningKey.UnlitEmissiveIntensity]: 1.3,
    [WallTileTuningKey.TopCaramelRed]: DEFAULT_WALL_TOP_CARAMEL_COLOR.red,
    [WallTileTuningKey.TopCaramelGreen]: DEFAULT_WALL_TOP_CARAMEL_COLOR.green,
    [WallTileTuningKey.TopCaramelBlue]: DEFAULT_WALL_TOP_CARAMEL_COLOR.blue,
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
