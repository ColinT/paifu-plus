import { OAuth2Client } from 'google-auth-library';
import { GoogleOAuthTokenResponsePayload } from './google-oauth-token-response-payload.js';
import { GoogleSignInService } from './google-sign-in-service.js';

export interface GoogleOAuthExchangeInput {
  authorizationCode: string;
  redirectUri: string;
  clientId: string;
  clientSecret: string;
  publicUserIdPepper: string;
}

export async function exchangeGoogleAuthorizationCodeForCustomToken(
  input: GoogleOAuthExchangeInput,
): Promise<string> {
  const oauthClient = new OAuth2Client(input.clientId, input.clientSecret);
  const tokenResponse = await oauthClient.getToken({
    code: input.authorizationCode,
    redirect_uri: input.redirectUri,
  });

  const tokenPayload = GoogleOAuthTokenResponsePayload.parse(tokenResponse.tokens);

  const googleSignInService = new GoogleSignInService({
    clientId: input.clientId,
    publicUserIdPepper: input.publicUserIdPepper,
  });
  return googleSignInService.getCustomFirebaseTokenFromGoogleIdToken(tokenPayload.idToken);
}
