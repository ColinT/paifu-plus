import { Component, input } from '@angular/core';
import { getPlayUiPanelLayoutClassNames } from './get-play-ui-panel-layout-class-names.js';
import { PlayUiPanelLayout } from './play-ui-panel-layout.js';

@Component({
  selector: 'app-play-ui-panel',
  templateUrl: './play-ui-panel.component.html',
})
export class PlayUiPanelComponent {
  readonly layout = input(PlayUiPanelLayout.Menu);

  protected readonly getPlayUiPanelLayoutClassNames = getPlayUiPanelLayoutClassNames;
}
