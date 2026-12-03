import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthenticationProviderId } from './authentication-provider-id';
import type { AuthenticationProvider } from './authentication-provider';
import { consumeOAuthState, createOAuthState, getOAuthCallbackUrl } from './oauth-callback-state';

const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_OAUTH_SCOPES = ['openid', 'email', 'profile'];

interface ExchangeOAuthSignInRequest {
  provider: AuthenticationProviderId;
  authorizationCode: string;
  redirectUri: string;
}

interface ExchangeOAuthSignInResponse {
  customToken: string;
}

interface AuthExchangeErrorBody {
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class GoogleAuthenticationProvider implements AuthenticationProvider {
  private readonly http = inject(HttpClient);

  readonly id = AuthenticationProviderId.Google;
  readonly callbackSegment = 'google';

  beginSignIn(): void {
    const clientId = environment.googleOAuthClientId;
    if (!clientId) {
      throw new Error(
        'Google OAuth client ID is not set. Add googleOAuthClientId to the Angular environment.',
      );
    }

    const redirectUri = getOAuthCallbackUrl(this.callbackSegment);
    const state = createOAuthState(this.id);
    const authorizeUrl = new URL(GOOGLE_AUTHORIZE_URL);
    authorizeUrl.searchParams.set('client_id', clientId);
    authorizeUrl.searchParams.set('redirect_uri', redirectUri);
    authorizeUrl.searchParams.set('response_type', 'code');
    authorizeUrl.searchParams.set('scope', GOOGLE_OAUTH_SCOPES.join(' '));
    authorizeUrl.searchParams.set('state', state);
    authorizeUrl.searchParams.set('prompt', 'select_account');

    window.location.assign(authorizeUrl.toString());
  }

  async exchangeAuthorizationCode(authorizationCode: string, state: string): Promise<string> {
    if (!consumeOAuthState(this.id, state)) {
      throw new Error('Sign-in state mismatch. Start sign-in again from the login page.');
    }

    const authExchangeBaseUrl = environment.authExchangeBaseUrl?.trim();
    if (!authExchangeBaseUrl) {
      throw new Error(
        'authExchangeBaseUrl is not set. Point it at @paifu/game-server (e.g. http://127.0.0.1:8080).',
      );
    }

    const redirectUri = getOAuthCallbackUrl(this.callbackSegment);
    const url = `${authExchangeBaseUrl.replace(/\/$/, '')}/v1/exchange-oauth-sign-in`;
    try {
      const response = await firstValueFrom(
        this.http.post<ExchangeOAuthSignInResponse>(url, {
          provider: this.id,
          authorizationCode,
          redirectUri,
        } satisfies ExchangeOAuthSignInRequest),
      );
      if (!response.customToken) {
        throw new Error('Token exchange did not return a Firebase session.');
      }
      return response.customToken;
    } catch (caughtError: unknown) {
      throw new Error(this.getHttpExchangeErrorMessage(caughtError));
    }
  }

  private getHttpExchangeErrorMessage(caughtError: unknown): string {
    if (
      typeof caughtError === 'object' &&
      caughtError !== null &&
      'error' in caughtError &&
      typeof (caughtError as { error: unknown }).error === 'object'
    ) {
      const errorBody = (caughtError as { error: AuthExchangeErrorBody }).error;
      if (errorBody.message) {
        return errorBody.message;
      }
    }
    if (typeof caughtError === 'object' && caughtError !== null && 'message' in caughtError) {
      return String((caughtError as { message: unknown }).message);
    }
    return 'Token exchange failed.';
  }
}
