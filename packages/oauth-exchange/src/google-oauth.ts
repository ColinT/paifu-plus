import { OAuth2Client } from 'google-auth-library';
import * as admin from 'firebase-admin';
import { AuthenticationProviderId } from './authentication-provider-id';
import type { AuthProviderLink } from './auth-provider-link';
import { AuthProviderLinkStore } from './firestore/auth-provider-link-store';
import { UserRecordStore } from './firestore/user-record-store';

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

  let firebaseUserId =
    (await authProviderLinkStore.findFirebaseUserIdForProviderSubject(
      AuthenticationProviderId.Google,
      externalSubjectId,
    )) ?? null;

  if (firebaseUserId) {
    await authProviderLinkStore.touchProviderLink(
      AuthenticationProviderId.Google,
      externalSubjectId,
    );
  } else {
    const createdUser = await admin.auth().createUser({
      email: idTokenPayload.email,
      displayName: idTokenPayload.name,
      photoURL: idTokenPayload.picture,
    });
    firebaseUserId = createdUser.uid;

    const link: AuthProviderLink = {
      firebaseUserId,
      provider: AuthenticationProviderId.Google,
      externalSubjectId,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await authProviderLinkStore.createProviderLink(link);
    await userRecordStore.ensureUserRecordForNewFirebaseUser(firebaseUserId);
  }

  return admin.auth().createCustomToken(firebaseUserId);
}
