import { AfterViewInit, Component, ElementRef, inject, viewChild } from '@angular/core';
import { AuthenticationService } from '../core/authentication.service';
import { GameHomeBridge } from '../core/game-home-bridge.js';
import { GameServerService } from '../core/game-server.service';
import { PlayCanvasShellComponent } from '../ui/play-canvas-shell.component.js';
import { PlayOverlayFrameComponent } from '../ui/play-overlay-frame.component.js';
import { PlayOverlayStageComponent } from '../ui/play-overlay-stage.component.js';
import { PlayUiButtonComponent } from '../ui/play-ui-button.component.js';
import { PlayUiLinkComponent } from '../ui/play-ui-link.component.js';
import { PlayUiPanelComponent } from '../ui/play-ui-panel.component.js';

@Component({
  imports: [
    PlayCanvasShellComponent,
    PlayOverlayFrameComponent,
    PlayOverlayStageComponent,
    PlayUiButtonComponent,
    PlayUiLinkComponent,
    PlayUiPanelComponent,
  ],
  providers: [GameHomeBridge],
  selector: 'app-home',
  styleUrl: './home-page.component.scss',
  templateUrl: './home-page.component.html',
})
export class HomePageComponent implements AfterViewInit {
  readonly authentication = inject(AuthenticationService);
  readonly gameServer = inject(GameServerService);
  private readonly homeBridge = inject(GameHomeBridge);

  private readonly homeCanvas = viewChild.required<ElementRef<HTMLCanvasElement>>('homeCanvas');

  ngAfterViewInit(): void {
    this.homeBridge.mountHomeCanvas(this.homeCanvas().nativeElement);
  }
}
