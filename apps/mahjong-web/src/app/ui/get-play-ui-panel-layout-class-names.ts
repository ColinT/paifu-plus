import { PlayUiPanelLayout } from './play-ui-panel-layout.js';

const PLAY_UI_PANEL_BASE_CLASS_NAMES =
  'box-border flex w-full flex-col rounded-sm bg-play-overlay-panel';

const PLAY_UI_PANEL_LAYOUT_CLASS_NAMES_BY_LAYOUT: Record<PlayUiPanelLayout, string> = {
  [PlayUiPanelLayout.Menu]: `${PLAY_UI_PANEL_BASE_CLASS_NAMES} max-w-lg gap-5 p-6 sm:p-10`,
  [PlayUiPanelLayout.Lobby]: `${PLAY_UI_PANEL_BASE_CLASS_NAMES} max-w-5xl gap-3 p-6 sm:p-10 lg:p-12`,
  [PlayUiPanelLayout.Room]: `${PLAY_UI_PANEL_BASE_CLASS_NAMES} max-w-4xl gap-4 p-6 sm:p-8 lg:p-10`,
  [PlayUiPanelLayout.Error]: `${PLAY_UI_PANEL_BASE_CLASS_NAMES} max-w-2xl min-h-64 items-center justify-center gap-5 p-6 text-center sm:p-8`,
};

export function getPlayUiPanelLayoutClassNames(layout: PlayUiPanelLayout): string {
  return PLAY_UI_PANEL_LAYOUT_CLASS_NAMES_BY_LAYOUT[layout];
}
