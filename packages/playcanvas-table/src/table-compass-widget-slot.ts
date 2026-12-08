/** Viewer-relative edge on the table compass widget (self at bottom). */
export enum TableCompassWidgetSlot {
  Bottom = 'bottom',
  Right = 'right',
  Top = 'top',
  Left = 'left',
}

const TABLE_COMPASS_WIDGET_SLOT_ORDER: readonly TableCompassWidgetSlot[] = [
  TableCompassWidgetSlot.Bottom,
  TableCompassWidgetSlot.Right,
  TableCompassWidgetSlot.Top,
  TableCompassWidgetSlot.Left,
];

export function getTableCompassWidgetSlotsInOrder(): readonly TableCompassWidgetSlot[] {
  return TABLE_COMPASS_WIDGET_SLOT_ORDER;
}
