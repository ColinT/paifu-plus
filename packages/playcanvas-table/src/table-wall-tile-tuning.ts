/** Wall-only defaults; not derived from hand-tile back / discard pond colors. */
const DEFAULT_WALL_SIDE_CARAMEL_COLOR = {
  red: 0.7812,
  green: 0.6552,
  blue: 0.3192,
} as const;

const DEFAULT_WALL_TOP_CARAMEL_COLOR = {
  red: 0.82,
  green: 0.69,
  blue: 0.34,
} as const;

const DEFAULT_WALL_TOP_FACE_COLOR = {
  red: 0.97,
  green: 0.95,
  blue: 0.9,
} as const;

export enum WallTileTuningSliderSection {
  Emissive = 'emissive',
  SideCaramel = 'sideCaramel',
  TopCaramel = 'topCaramel',
  TopFace = 'topFace',
}

export enum WallTileTuningKey {
  UnlitEmissiveIntensity = 'unlitEmissiveIntensity',
  SideCaramelRed = 'sideCaramelRed',
  SideCaramelGreen = 'sideCaramelGreen',
  SideCaramelBlue = 'sideCaramelBlue',
  TopCaramelRed = 'topCaramelRed',
  TopCaramelGreen = 'topCaramelGreen',
  TopCaramelBlue = 'topCaramelBlue',
  TopFaceRed = 'topFaceRed',
  TopFaceGreen = 'topFaceGreen',
  TopFaceBlue = 'topFaceBlue',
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
  WallTileTuningSliderSection.SideCaramel,
  WallTileTuningSliderSection.TopCaramel,
  WallTileTuningSliderSection.TopFace,
];

export const WALL_TILE_TUNING_SECTION_TITLE: Record<WallTileTuningSliderSection, string> = {
  [WallTileTuningSliderSection.Emissive]: 'Emissive',
  [WallTileTuningSliderSection.SideCaramel]: 'Side caramel',
  [WallTileTuningSliderSection.TopCaramel]: 'Top caramel',
  [WallTileTuningSliderSection.TopFace]: 'Top face cream',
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
    key: WallTileTuningKey.SideCaramelRed,
    label: 'Red',
    section: WallTileTuningSliderSection.SideCaramel,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.SideCaramelGreen,
    label: 'Green',
    section: WallTileTuningSliderSection.SideCaramel,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.SideCaramelBlue,
    label: 'Blue',
    section: WallTileTuningSliderSection.SideCaramel,
    min: 0,
    max: 1,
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
    key: WallTileTuningKey.TopFaceRed,
    label: 'Red',
    section: WallTileTuningSliderSection.TopFace,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.TopFaceGreen,
    label: 'Green',
    section: WallTileTuningSliderSection.TopFace,
    min: 0,
    max: 1,
    step: 0.01,
  },
  {
    key: WallTileTuningKey.TopFaceBlue,
    label: 'Blue',
    section: WallTileTuningSliderSection.TopFace,
    min: 0,
    max: 1,
    step: 0.01,
  },
];

export function createDefaultWallTileTuning(): WallTileTuningValues {
  return {
    [WallTileTuningKey.UnlitEmissiveIntensity]: 1.3,
    [WallTileTuningKey.SideCaramelRed]: DEFAULT_WALL_SIDE_CARAMEL_COLOR.red,
    [WallTileTuningKey.SideCaramelGreen]: DEFAULT_WALL_SIDE_CARAMEL_COLOR.green,
    [WallTileTuningKey.SideCaramelBlue]: DEFAULT_WALL_SIDE_CARAMEL_COLOR.blue,
    [WallTileTuningKey.TopCaramelRed]: DEFAULT_WALL_TOP_CARAMEL_COLOR.red,
    [WallTileTuningKey.TopCaramelGreen]: DEFAULT_WALL_TOP_CARAMEL_COLOR.green,
    [WallTileTuningKey.TopCaramelBlue]: DEFAULT_WALL_TOP_CARAMEL_COLOR.blue,
    [WallTileTuningKey.TopFaceRed]: DEFAULT_WALL_TOP_FACE_COLOR.red,
    [WallTileTuningKey.TopFaceGreen]: DEFAULT_WALL_TOP_FACE_COLOR.green,
    [WallTileTuningKey.TopFaceBlue]: DEFAULT_WALL_TOP_FACE_COLOR.blue,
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
