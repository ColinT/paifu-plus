import { booleanAttribute, Component, input } from '@angular/core';

@Component({
  host: {
    class: 'play-overlay-frame',
    '[class.play-overlay-frame-canvas-passthrough]': 'isCanvasInteractionPassthrough()',
  },
  selector: 'app-play-overlay-frame',
  template: '<ng-content />',
  styleUrl: './play-overlay-frame.component.scss',
})
export class PlayOverlayFrameComponent {
  /** When true, clicks pass through the frame to the canvas except on centered UI. */
  readonly isCanvasInteractionPassthrough = input(false, { transform: booleanAttribute });
}
