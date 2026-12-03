import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { AuthenticationProviderId } from '../core/authentication/authentication-provider-id';
import { AuthenticationService } from '../core/authentication.service';

@Component({
  imports: [RouterLink],
  selector: 'app-login',
  styleUrl: './login-page.component.scss',
  templateUrl: './login-page.component.html',
})
export class LoginPageComponent {
  readonly authentication = inject(AuthenticationService);
  readonly isGoogleOAuthReady = Boolean(environment.googleOAuthClientId);

  beginGoogleSignIn(): void {
    this.authentication.beginSignIn(AuthenticationProviderId.Google);
  }
}
