import { booleanAttribute, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlayUiButtonLayout } from './play-ui-button-layout.js';

@Component({
  imports: [RouterLink],
  selector: 'app-play-ui-button',
  templateUrl: './play-ui-button.component.html',
  styleUrl: './play-ui-button.component.scss',
})
export class PlayUiButtonComponent {
  readonly label = input.required<string>();
  readonly hrefRoute = input<string | undefined>(undefined);
  readonly isSelected = input(false, { transform: booleanAttribute });
  readonly isDisabled = input(false, { transform: booleanAttribute });
  readonly layout = input(PlayUiButtonLayout.Default);

  protected readonly playUiButtonLayout = PlayUiButtonLayout;
}
