import { randomUUID } from 'node:crypto';
import { getAuth } from 'firebase-admin/auth';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';
import { AuthProviderLinkStore } from './firestore/auth-provider-link-store.js';
import { UserRecordStore } from './firestore/user-record-store.js';
import type { UserRecordUpsert } from './user-record.js';
import { isTwitchUserAllowlisted } from './twitch-user-allowlist.js';

const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';
const TWITCH_VALIDATE_URL = 'https://id.twitch.tv/oauth2/validate';
export interface TwitchOAuthExchangeInput {
  authorizationCode: string;
  redirectUri: string;
  clientId: string;
  clientSecret: string;
  twitchOauthUserAllowlist: string;
}

interface TwitchTokenResponse {
  access_token?: string;
}

interface TwitchValidateResponse {
  user_id?: string;
}

export async function exchangeTwitchAuthorizationCodeForCustomToken(
  input: TwitchOAuthExchangeInput,
): Promise<string> {
  const tokenBody = new URLSearchParams({
    client_id: input.clientId,
    client_secret: input.clientSecret,
    code: input.authorizationCode,
    grant_type: 'authorization_code',
    redirect_uri: input.redirectUri,
  });

  const tokenResponse = await fetch(TWITCH_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenBody.toString(),
  });

  if (!tokenResponse.ok) {
    const detail = await tokenResponse.text();
    throw new Error(`Twitch token exchange failed (${tokenResponse.status}): ${detail}`);
  }

  const tokenPayload = (await tokenResponse.json()) as TwitchTokenResponse;
  const accessToken = tokenPayload.access_token;
  if (!accessToken) {
    throw new Error('Twitch token response did not include an access token.');
  }

  const validateResponse = await fetch(TWITCH_VALIDATE_URL, {
    headers: { Authorization: `OAuth ${accessToken}` },
  });

  if (!validateResponse.ok) {
    const detail = await validateResponse.text();
    throw new Error(`Twitch token validation failed (${validateResponse.status}): ${detail}`);
  }

  const validatePayload = (await validateResponse.json()) as TwitchValidateResponse;
  const externalSubjectId = validatePayload.user_id?.trim();
  if (!externalSubjectId) {
    throw new Error('Twitch validate response did not include a user ID.');
  }

  if (!isTwitchUserAllowlisted(externalSubjectId, input.twitchOauthUserAllowlist)) {
    throw new ExchangeOAuthSignInError(
      ExchangeOAuthSignInErrorCode.PermissionDenied,
      'Sign-in is limited to invited players.',
    );
  }

  const authProviderLinkStore = new AuthProviderLinkStore();
  const userRecordStore = new UserRecordStore();

  const firebaseUserId = await authProviderLinkStore.resolveFirebaseUserId(
    AuthenticationProviderId.Twitch,
    externalSubjectId,
    async () => {
      const createdUser = await getAuth().createUser({});
      const userRecord: UserRecordUpsert = { publicPlayerId: randomUUID() };
      await userRecordStore.upsert(createdUser.uid, userRecord);
      return createdUser.uid;
    },
  );

  return getAuth().createCustomToken(firebaseUserId);
}
