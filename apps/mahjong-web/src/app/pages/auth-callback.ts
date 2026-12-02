import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthenticationService } from '../core/authentication.service';

@Component({
  imports: [RouterLink],
  selector: 'app-auth-callback',
  template: `
    <section class="page">
      <h1>Signing in</h1>
      @if (authentication.isBusy()) {
        <p>Completing sign-in…</p>
      } @else if (authentication.error(); as errorMessage) {
        <p class="error">{{ errorMessage }}</p>
        <p><a routerLink="/login">Back to login</a></p>
      } @else if (completed()) {
        <p>Sign-in complete.</p>
        <p><a routerLink="/lobby">Continue to lobby</a></p>
      }
    </section>
  `,
})
export class AuthCallbackPage implements OnInit {
  readonly authentication = inject(AuthenticationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly completed = signal(false);

  ngOnInit(): void {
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
