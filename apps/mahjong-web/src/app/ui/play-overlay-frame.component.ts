import { booleanAttribute, Component, input } from '@angular/core';

@Component({
  host: {
    class:
      'absolute inset-0 z-[1] flex items-center justify-center overflow-auto bg-play-overlay-background p-4 font-sans text-play-overlay-foreground sm:p-6',
    '[class.pointer-events-none]': 'isCanvasInteractionPassthrough()',
  },
  selector: 'app-play-overlay-frame',
  template: '<ng-content />',
})
export class PlayOverlayFrameComponent {
  /** When true, clicks pass through the frame to the canvas except on centered UI. */
  readonly isCanvasInteractionPassthrough = input(false, { transform: booleanAttribute });
}
