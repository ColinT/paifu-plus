import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthenticationProviderId } from '../core/authentication/authentication-provider-id';
import { AuthenticationService } from '../core/authentication.service';
import { UserRecordService } from '../core/user-record.service';
import { SignInPhase } from '../core/authentication/sign-in-phase';

@Component({
  imports: [RouterLink],
  selector: 'app-login',
  styleUrl: './login-page.component.scss',
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  readonly authentication = inject(AuthenticationService);
  readonly userRecord = inject(UserRecordService);
  readonly signInPhase = SignInPhase;
  readonly isTwitchOAuthReady = Boolean(environment.twitchOAuthClientId);

  beginTwitchSignIn(): void {
    this.authentication.beginSignIn(AuthenticationProviderId.Twitch);
  }
}
