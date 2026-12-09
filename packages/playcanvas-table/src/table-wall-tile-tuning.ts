/** Wall-only defaults; not derived from hand-tile back / discard pond colors. */
const DEFAULT_WALL_TOP_CARAMEL_COLOR = {
  red: 0.7812,
  green: 0.6552,
  blue: 0.3192,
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

export enum WallTileTuningSliderSection {
  Emissive = 'emissive',
  TopCaramel = 'topCaramel',
  SideCaramel = 'sideCaramel',
  SideCream = 'sideCream',
  UndersideFace = 'undersideFace',
}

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
  WallTileTuningSliderSection.SideCaramel,
  WallTileTuningSliderSection.SideCream,
  WallTileTuningSliderSection.UndersideFace,
];

export const WALL_TILE_TUNING_SECTION_TITLE: Record<WallTileTuningSliderSection, string> = {
  [WallTileTuningSliderSection.Emissive]: 'Emissive',
  [WallTileTuningSliderSection.TopCaramel]: 'Top caramel (flat up-facing cap)',
  [WallTileTuningSliderSection.SideCaramel]: 'Side caramel (band on sides)',
  [WallTileTuningSliderSection.SideCream]: 'Side cream (visible sides)',
  [WallTileTuningSliderSection.UndersideFace]: 'Underside face (hidden)',
};

function createColorSliderSpecs(
  section: WallTileTuningSliderSection,
  redKey: WallTileTuningKey,
  greenKey: WallTileTuningKey,
  blueKey: WallTileTuningKey,
): readonly WallTileTuningSliderSpec[] {
  return [
    { key: redKey, label: 'Red', section, min: 0, max: 1, step: 0.01 },
    { key: greenKey, label: 'Green', section, min: 0, max: 1, step: 0.01 },
    { key: blueKey, label: 'Blue', section, min: 0, max: 1, step: 0.01 },
  ];
}

export const WALL_TILE_TUNING_SLIDER_SPECS: readonly WallTileTuningSliderSpec[] = [
  {
    key: WallTileTuningKey.UnlitEmissiveIntensity,
    label: 'Intensity',
    section: WallTileTuningSliderSection.Emissive,
    min: 0,
    max: 2,
    step: 0.01,
  },
  ...createColorSliderSpecs(
    WallTileTuningSliderSection.TopCaramel,
    WallTileTuningKey.TopCaramelRed,
    WallTileTuningKey.TopCaramelGreen,
    WallTileTuningKey.TopCaramelBlue,
  ),
  ...createColorSliderSpecs(
    WallTileTuningSliderSection.SideCaramel,
    WallTileTuningKey.SideCaramelRed,
    WallTileTuningKey.SideCaramelGreen,
    WallTileTuningKey.SideCaramelBlue,
  ),
  ...createColorSliderSpecs(
    WallTileTuningSliderSection.SideCream,
    WallTileTuningKey.SideCreamRed,
    WallTileTuningKey.SideCreamGreen,
    WallTileTuningKey.SideCreamBlue,
  ),
  ...createColorSliderSpecs(
    WallTileTuningSliderSection.UndersideFace,
    WallTileTuningKey.UndersideFaceRed,
    WallTileTuningKey.UndersideFaceGreen,
    WallTileTuningKey.UndersideFaceBlue,
  ),
];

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
