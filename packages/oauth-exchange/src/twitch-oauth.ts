import { getAuth } from 'firebase-admin/auth';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';
import { AuthProviderLinkStore } from './firestore/auth-provider-link-store.js';
import { UserRecordStore } from './firestore/user-record-store.js';
import { isTwitchUserAllowlisted } from './twitch-user-allowlist.js';

const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';
const TWITCH_VALIDATE_URL = 'https://id.twitch.tv/oauth2/validate';
const TWITCH_USERS_URL = 'https://api.twitch.tv/helix/users';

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
  login?: string;
}

interface TwitchHelixUsersResponse {
  data?: Array<{
    display_name?: string;
    email?: string;
  }>;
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

  const login = validatePayload.login?.trim();
  let displayName = login;
  let email: string | undefined;

  const usersResponse = await fetch(TWITCH_USERS_URL, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Client-Id': input.clientId,
    },
  });

  if (usersResponse.ok) {
    const usersPayload = (await usersResponse.json()) as TwitchHelixUsersResponse;
    const twitchUser = usersPayload.data?.[0];
    if (twitchUser?.display_name) {
      displayName = twitchUser.display_name;
    }
    if (twitchUser?.email) {
      email = twitchUser.email;
    }
  }

  const authProviderLinkStore = new AuthProviderLinkStore();
  const userRecordStore = new UserRecordStore();

  const claim = await authProviderLinkStore.claim(
    AuthenticationProviderId.Twitch,
    externalSubjectId,
  );

  let firebaseUserId: string;
  if (claim.status === 'existing') {
    firebaseUserId = claim.firebaseUserId;
    await authProviderLinkStore.update(AuthenticationProviderId.Twitch, externalSubjectId);
  } else {
    const createdUser = await getAuth().createUser({
      displayName,
      email,
    });
    firebaseUserId = createdUser.uid;

    await authProviderLinkStore.complete(
      AuthenticationProviderId.Twitch,
      externalSubjectId,
      firebaseUserId,
    );
    await userRecordStore.set(firebaseUserId);
  }

  return getAuth().createCustomToken(firebaseUserId);
}
