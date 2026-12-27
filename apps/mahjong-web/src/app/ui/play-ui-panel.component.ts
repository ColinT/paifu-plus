import { Component, input } from '@angular/core';
import { PlayUiPanelLayout } from './play-ui-panel-layout.js';

@Component({
  selector: 'app-play-ui-panel',
  templateUrl: './play-ui-panel.component.html',
  styleUrl: './play-ui-panel.component.scss',
})
export class PlayUiPanelComponent {
  readonly layout = input(PlayUiPanelLayout.Menu);

  protected readonly playUiPanelLayout = PlayUiPanelLayout;
}
