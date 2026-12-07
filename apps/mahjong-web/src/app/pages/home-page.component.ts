import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthenticationService } from '../core/authentication.service';
import { GameServerService } from '../core/game-server.service';
import { UserRecordService } from '../core/user-record.service';

@Component({
  imports: [RouterLink],
  selector: 'app-home',
  styleUrl: './home-page.component.scss',
  templateUrl: './home-page.component.html',
})
export class HomePageComponent {
  readonly authentication = inject(AuthenticationService);
  readonly userRecord = inject(UserRecordService);
  readonly gameServer = inject(GameServerService);
}
