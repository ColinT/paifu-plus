import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '../core/authentication.service';

@Component({
  imports: [RouterLink],
  selector: 'app-auth-callback',
  styleUrl: './auth-callback-page.component.scss',
  templateUrl: './auth-callback-page.component.html',
})
export class AuthCallbackPageComponent implements OnInit {
  readonly authentication = inject(AuthenticationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly completed = signal(false);
  private callbackHandled = false;

  ngOnInit(): void {
    if (this.callbackHandled) {
      return;
    }
    this.callbackHandled = true;
    void this.completeSignInFromRoute();
  }

  private async completeSignInFromRoute(): Promise<void> {
    const callbackSegment = this.route.snapshot.paramMap.get('providerId');
    if (!callbackSegment) {
      this.authentication.error.set('Missing authentication provider in callback URL.');
      return;
    }

    const provider = this.authentication.getProviderForCallbackSegment(callbackSegment);
    if (!provider) {
      this.authentication.error.set(`Unknown authentication provider: ${callbackSegment}`);
      return;
    }

    const authorizationCode = this.route.snapshot.queryParamMap.get('code');
    const state = this.route.snapshot.queryParamMap.get('state');
    const providerError = this.route.snapshot.queryParamMap.get('error');

    if (providerError) {
      this.authentication.error.set(`Provider declined sign-in (${providerError}).`);
      return;
    }
    if (!authorizationCode || !state) {
      this.authentication.error.set('OAuth callback is missing authorization code or state.');
      return;
    }

    try {
      await this.authentication.completeSignInFromCallback(provider.id, authorizationCode, state);
      this.completed.set(true);
      await this.router.navigateByUrl('/lobby');
    } catch {
      // error signal set by AuthenticationService
    }
  }
}
