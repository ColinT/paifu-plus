import { PlayUiControlLayout } from './play-ui-control-layout.js';

const PLAY_UI_CONTROL_LAYOUT_CLASS_NAMES_BY_LAYOUT: Record<PlayUiControlLayout, string> = {
  [PlayUiControlLayout.Default]: '',
  [PlayUiControlLayout.FullWidth]: 'w-full',
  [PlayUiControlLayout.Action]: 'w-full sm:w-56',
  [PlayUiControlLayout.Numpad]: 'min-h-12 w-full text-base sm:w-20',
};

export function getPlayUiControlLayoutClassNames(layout: PlayUiControlLayout): string {
  return PLAY_UI_CONTROL_LAYOUT_CLASS_NAMES_BY_LAYOUT[layout];
}
