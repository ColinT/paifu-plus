import { TwitchSignInService } from './twitch-sign-in-service.js';

const TWITCH_TOKEN_URL = 'https://id.twitch.tv/oauth2/token';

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

  const twitchSignInService = new TwitchSignInService({
    twitchOauthUserAllowlist: input.twitchOauthUserAllowlist,
  });
  return twitchSignInService.getCustomFirebaseTokenFromTwitchAccessToken(accessToken);
}
