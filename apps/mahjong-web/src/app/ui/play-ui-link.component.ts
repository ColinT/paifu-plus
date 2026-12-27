import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { getPlayUiControlLayoutClassNames } from './get-play-ui-control-layout-class-names.js';
import { PlayUiControlLayout } from './play-ui-control-layout.js';

@Component({
  imports: [RouterLink],
  selector: 'app-play-ui-link',
  templateUrl: './play-ui-link.component.html',
})
export class PlayUiLinkComponent {
  readonly label = input.required<string>();
  readonly hrefRoute = input.required<string>();
  readonly layout = input(PlayUiControlLayout.Default);

  protected readonly getPlayUiControlLayoutClassNames = getPlayUiControlLayoutClassNames;
}
