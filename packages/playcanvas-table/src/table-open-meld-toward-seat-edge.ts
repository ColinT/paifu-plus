import { DISCARD_TILE_WORLD_DEPTH, DISCARD_TILE_WORLD_WIDTH } from './discard-pond-placement.js';

/** Which tile edge sits on the shared toward-seat back-edge line (center = backEdge + offset). */
export enum TableOpenMeldTowardSeatEdgeReference {
  BackEdgePlusHalfDepth = 'back_edge_plus_half_depth',
  BackEdgeMinusHalfDepth = 'back_edge_minus_half_depth',
  BackEdgePlusHalfWidth = 'back_edge_plus_half_width',
  BackEdgeMinusHalfWidth = 'back_edge_minus_half_width',
}

export type TableOpenMeldTowardSeatEdgeAlignment = {
  readonly faceUp: TableOpenMeldTowardSeatEdgeReference;
  readonly calledInPlane: TableOpenMeldTowardSeatEdgeReference;
};

const ALL_TOWARD_SEAT_EDGE_REFERENCES: readonly TableOpenMeldTowardSeatEdgeReference[] = [
  TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfDepth,
  TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfDepth,
  TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfWidth,
  TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfWidth,
];

export function getOpenMeldTileCenterAlongTowardSeatFromBackEdge(
  rowTowardSeatBackEdge: number,
  edgeReference: TableOpenMeldTowardSeatEdgeReference,
): number {
  switch (edgeReference) {
    case TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfDepth:
      return rowTowardSeatBackEdge + DISCARD_TILE_WORLD_DEPTH * 0.5;
    case TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfDepth:
      return rowTowardSeatBackEdge - DISCARD_TILE_WORLD_DEPTH * 0.5;
    case TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfWidth:
      return rowTowardSeatBackEdge + DISCARD_TILE_WORLD_WIDTH * 0.5;
    case TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfWidth:
      return rowTowardSeatBackEdge - DISCARD_TILE_WORLD_WIDTH * 0.5;
    default: {
      const _exhaustive: never = edgeReference;
      return _exhaustive;
    }
  }
}

export function getTableOpenMeldTowardSeatEdgeShortLabel(
  edgeReference: TableOpenMeldTowardSeatEdgeReference,
): string {
  switch (edgeReference) {
    case TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfDepth:
      return 'back + ½ depth';
    case TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfDepth:
      return 'back − ½ depth';
    case TableOpenMeldTowardSeatEdgeReference.BackEdgePlusHalfWidth:
      return 'back + ½ width';
    case TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfWidth:
      return 'back − ½ width';
    default: {
      const _exhaustive: never = edgeReference;
      return _exhaustive;
    }
  }
}

export function getTableOpenMeldTowardSeatAlignmentPresetLabel(
  alignment: TableOpenMeldTowardSeatEdgeAlignment,
): string {
  return `Face-up: ${getTableOpenMeldTowardSeatEdgeShortLabel(alignment.faceUp)} · Rotated: ${getTableOpenMeldTowardSeatEdgeShortLabel(alignment.calledInPlane)}`;
}

export function getTableOpenMeldTowardSeatAlignmentPresetButtonLabel(
  preset: TableOpenMeldTowardSeatAlignmentPreset,
): string {
  return `${preset.displayNumber}. ${getTableOpenMeldTowardSeatAlignmentPresetLabel(preset)}`;
}

export function getTableOpenMeldTowardSeatAlignmentPresetForAlignment(
  alignment: TableOpenMeldTowardSeatEdgeAlignment,
): TableOpenMeldTowardSeatAlignmentPreset | undefined {
  return TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS.find(
    (preset) =>
      preset.faceUp === alignment.faceUp && preset.calledInPlane === alignment.calledInPlane,
  );
}

export type TableOpenMeldTowardSeatAlignmentPreset = TableOpenMeldTowardSeatEdgeAlignment & {
  /** Stable 1–16 id for the alignment picker. */
  readonly displayNumber: number;
  readonly presetId: string;
};

function createPresetId(alignment: TableOpenMeldTowardSeatEdgeAlignment): string {
  return `${alignment.faceUp}__${alignment.calledInPlane}`;
}

function createAllTowardSeatAlignmentPresets(): readonly TableOpenMeldTowardSeatAlignmentPreset[] {
  const presets: TableOpenMeldTowardSeatAlignmentPreset[] = [];
  let displayNumber = 1;
  for (const faceUp of ALL_TOWARD_SEAT_EDGE_REFERENCES) {
    for (const calledInPlane of ALL_TOWARD_SEAT_EDGE_REFERENCES) {
      const alignment = { faceUp, calledInPlane };
      presets.push({
        ...alignment,
        displayNumber,
        presetId: createPresetId(alignment),
      });
      displayNumber += 1;
    }
  }
  return presets;
}

export const TABLE_OPEN_MELD_TOWARD_SEAT_ALIGNMENT_PRESETS = createAllTowardSeatAlignmentPresets();

/** Preset 8: face-up back − ½ depth · rotated (called) back − ½ width. */
const defaultTowardSeatEdgeAlignment: TableOpenMeldTowardSeatEdgeAlignment = {
  faceUp: TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfDepth,
  calledInPlane: TableOpenMeldTowardSeatEdgeReference.BackEdgeMinusHalfWidth,
};

let towardSeatEdgeAlignment: TableOpenMeldTowardSeatEdgeAlignment = {
  ...defaultTowardSeatEdgeAlignment,
};

export function getTableOpenMeldTowardSeatEdgeAlignment(): TableOpenMeldTowardSeatEdgeAlignment {
  return { ...towardSeatEdgeAlignment };
}

export function setTableOpenMeldTowardSeatEdgeAlignment(
  alignment: TableOpenMeldTowardSeatEdgeAlignment,
): void {
  towardSeatEdgeAlignment = { ...alignment };
}

/** @internal test helper */
export function replaceTableOpenMeldTowardSeatEdgeAlignmentForTest(
  alignment: TableOpenMeldTowardSeatEdgeAlignment,
): void {
  towardSeatEdgeAlignment = { ...alignment };
}
