/** Hand-end modal width — fits long winning rows (multiple kans / open melds). */
export const TABLE_HAND_END_PANEL_WIDTH_PX = 920;
export const TABLE_HAND_END_PANEL_HEIGHT_PX = 420;
export const TABLE_HAND_END_PANEL_HORIZONTAL_INSET_PX = 48;

export const TABLE_HAND_END_LABEL_MAX_WIDTH_PX =
  TABLE_HAND_END_PANEL_WIDTH_PX - TABLE_HAND_END_PANEL_HORIZONTAL_INSET_PX * 2;

export function getTableHandEndContentRowLeftOffsetPx(): number {
  return -TABLE_HAND_END_PANEL_WIDTH_PX / 2 + TABLE_HAND_END_PANEL_HORIZONTAL_INSET_PX;
}

export function getTableHandEndStepLabelCenterOffsetPx(): number {
  return TABLE_HAND_END_PANEL_WIDTH_PX / 2 - 100;
}
