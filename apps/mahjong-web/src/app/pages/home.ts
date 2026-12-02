import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthenticationService } from '../core/authentication.service';
import { GameServerService } from '../core/game-server.service';

@Component({
  imports: [RouterLink],
  selector: 'app-home',
  styleUrl: './home.scss',
  templateUrl: './home.html',
})
export class HomePage {
  readonly authentication = inject(AuthenticationService);
  readonly gameServer = inject(GameServerService);
}
