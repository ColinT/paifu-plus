import { AfterViewInit, Component, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthenticationService } from '../core/authentication.service';
import { GameHomeBridge } from '../core/game-home-bridge.js';
import { GameServerService } from '../core/game-server.service';

@Component({
  imports: [RouterLink],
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
