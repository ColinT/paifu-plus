import { booleanAttribute, Component, input } from '@angular/core';
import { getPlayUiControlLayoutClassNames } from './get-play-ui-control-layout-class-names.js';
import { PlayUiControlLayout } from './play-ui-control-layout.js';

@Component({
  selector: 'app-play-ui-button',
  templateUrl: './play-ui-button.component.html',
})
export class PlayUiButtonComponent {
  readonly label = input.required<string>();
  readonly isSelected = input(false, { transform: booleanAttribute });
  readonly isDisabled = input(false, { transform: booleanAttribute });
  readonly layout = input(PlayUiControlLayout.Default);

  protected readonly getPlayUiControlLayoutClassNames = getPlayUiControlLayoutClassNames;
}
