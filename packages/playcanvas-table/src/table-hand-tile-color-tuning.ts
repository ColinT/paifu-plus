import { Color } from 'playcanvas';

export enum HandTileColorTuningKey {
  BackRed = 'backRed',
  BackGreen = 'backGreen',
  BackBlue = 'backBlue',
  CreamRed = 'creamRed',
  CreamGreen = 'creamGreen',
  CreamBlue = 'creamBlue',
  SideCaramelGain = 'sideCaramelGain',
  SideCreamGain = 'sideCreamGain',
  FaceEmissiveRed = 'faceEmissiveRed',
  FaceEmissiveGreen = 'faceEmissiveGreen',
  FaceEmissiveBlue = 'faceEmissiveBlue',
  UnlitEmissiveIntensity = 'unlitEmissiveIntensity',
}

export type HandTileColorTuningValues = Record<HandTileColorTuningKey, number>;

export enum HandTileColorTuningGroup {
  Back = 'back',
  Cream = 'cream',
  Sides = 'sides',
  Face = 'face',
  Rendering = 'rendering',
}

export type HandTileColorTuningControlSpec = {
  readonly key: HandTileColorTuningKey;
  readonly group: HandTileColorTuningGroup;
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step: number;
};

export function createDefaultHandTileColorTuning(): HandTileColorTuningValues {
  return {
    [HandTileColorTuningKey.BackRed]: 0.93,
    [HandTileColorTuningKey.BackGreen]: 0.78,
    [HandTileColorTuningKey.BackBlue]: 0.38,
    [HandTileColorTuningKey.CreamRed]: 0.97,
    [HandTileColorTuningKey.CreamGreen]: 0.95,
    [HandTileColorTuningKey.CreamBlue]: 0.9,
    [HandTileColorTuningKey.SideCaramelGain]: 0.84,
    [HandTileColorTuningKey.SideCreamGain]: 0.76,
    [HandTileColorTuningKey.FaceEmissiveRed]: 1,
    [HandTileColorTuningKey.FaceEmissiveGreen]: 1,
    [HandTileColorTuningKey.FaceEmissiveBlue]: 1,
    [HandTileColorTuningKey.UnlitEmissiveIntensity]: 0.8,
  };
}

let handTileColorTuningValues = createDefaultHandTileColorTuning();

export function getHandTileColorTuningValues(): HandTileColorTuningValues {
  return { ...handTileColorTuningValues };
}

export function getHandTileColorTuningValue(key: HandTileColorTuningKey): number {
  return handTileColorTuningValues[key];
}

export function setHandTileColorTuningValue(key: HandTileColorTuningKey, value: number): void {
  handTileColorTuningValues = { ...handTileColorTuningValues, [key]: value };
}

export function resetHandTileColorTuning(): void {
  handTileColorTuningValues = createDefaultHandTileColorTuning();
}

export function getHandTileColorTuningControlSpecs(): readonly HandTileColorTuningControlSpec[] {
  return [
    {
      key: HandTileColorTuningKey.BackRed,
      group: HandTileColorTuningGroup.Back,
      label: 'Back red',
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.BackGreen,
      group: HandTileColorTuningGroup.Back,
      label: 'Back green',
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.BackBlue,
      group: HandTileColorTuningGroup.Back,
      label: 'Back blue',
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.CreamRed,
      group: HandTileColorTuningGroup.Cream,
      label: 'Cream red',
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.CreamGreen,
      group: HandTileColorTuningGroup.Cream,
      label: 'Cream green',
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.CreamBlue,
      group: HandTileColorTuningGroup.Cream,
      label: 'Cream blue',
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.SideCaramelGain,
      group: HandTileColorTuningGroup.Sides,
      label: 'Side caramel gain',
      min: 0,
      max: 1.5,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.SideCreamGain,
      group: HandTileColorTuningGroup.Sides,
      label: 'Side cream gain',
      min: 0,
      max: 1.5,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.FaceEmissiveRed,
      group: HandTileColorTuningGroup.Face,
      label: 'Face emissive red',
      min: 0,
      max: 2,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.FaceEmissiveGreen,
      group: HandTileColorTuningGroup.Face,
      label: 'Face emissive green',
      min: 0,
      max: 2,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.FaceEmissiveBlue,
      group: HandTileColorTuningGroup.Face,
      label: 'Face emissive blue',
      min: 0,
      max: 2,
      step: 0.01,
    },
    {
      key: HandTileColorTuningKey.UnlitEmissiveIntensity,
      group: HandTileColorTuningGroup.Rendering,
      label: 'Unlit emissive intensity',
      min: 0,
      max: 2,
      step: 0.01,
    },
  ];
}

export function getHandTileBackColorFromTuning(): Color {
  const values = getHandTileColorTuningValues();
  return new Color(
    values[HandTileColorTuningKey.BackRed],
    values[HandTileColorTuningKey.BackGreen],
    values[HandTileColorTuningKey.BackBlue],
  );
}

export function getHandTileTopCreamColorFromTuning(): Color {
  const values = getHandTileColorTuningValues();
  return new Color(
    values[HandTileColorTuningKey.CreamRed],
    values[HandTileColorTuningKey.CreamGreen],
    values[HandTileColorTuningKey.CreamBlue],
  );
}

/** @internal test helper */
export function replaceHandTileColorTuningForTest(values: HandTileColorTuningValues): void {
  handTileColorTuningValues = { ...values };
}
