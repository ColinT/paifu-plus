/** Placeholder for kyoku init; seven-pair scoring rules land in the scoring restore PR. */

export enum ChiitoitsuMode {
  Standard = 'standard',
  Kansai = 'kansai',
}

export type ChiitoitsuModeId = ChiitoitsuMode;

export function defaultChiitoitsuMode(): ChiitoitsuModeId {
  return ChiitoitsuMode.Standard;
}
