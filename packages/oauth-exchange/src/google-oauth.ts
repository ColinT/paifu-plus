import { randomUUID } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { getAuth } from 'firebase-admin/auth';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import { AuthProviderLinkStore } from './firestore/auth-provider-link-store.js';
import { UserRecordStore } from './firestore/user-record-store.js';
import type { UserRecordUpsert } from './user-record.js';

export interface GoogleOAuthExchangeInput {
  authorizationCode: string;
  redirectUri: string;
  clientId: string;
  clientSecret: string;
}

export async function exchangeGoogleAuthorizationCodeForCustomToken(
  input: GoogleOAuthExchangeInput,
): Promise<string> {
  const oauthClient = new OAuth2Client(input.clientId, input.clientSecret);
  const tokenResponse = await oauthClient.getToken({
    code: input.authorizationCode,
    redirect_uri: input.redirectUri,
  });

  const idToken = tokenResponse.tokens.id_token;
  if (!idToken) {
    throw new Error('Google token response did not include an ID token.');
  }

  const ticket = await oauthClient.verifyIdToken({
    idToken,
    audience: input.clientId,
  });
  const idTokenPayload = ticket.getPayload();
  if (!idTokenPayload?.sub) {
    throw new Error('Google ID token did not include a subject identifier.');
  }

  const externalSubjectId = idTokenPayload.sub;
  const authProviderLinkStore = new AuthProviderLinkStore();
  const userRecordStore = new UserRecordStore();

  const firebaseUserId = await authProviderLinkStore.resolveFirebaseUserId(
    AuthenticationProviderId.Google,
    externalSubjectId,
    async () => {
      const createdUser = await getAuth().createUser({
        email: idTokenPayload.email,
        displayName: idTokenPayload.name,
        photoURL: idTokenPayload.picture,
      });
      const userRecord: UserRecordUpsert = { publicPlayerId: randomUUID() };
      await userRecordStore.upsert(createdUser.uid, userRecord);
      return createdUser.uid;
    },
  );

  return getAuth().createCustomToken(firebaseUserId);
}
