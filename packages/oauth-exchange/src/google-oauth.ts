import { OAuth2Client } from 'google-auth-library';
import * as admin from 'firebase-admin';
import { AuthenticationProviderId } from './authentication-provider-id';
import { getGoogleAuthProviderMetadata } from './auth-provider-metadata';
import {
  AUTH_PROVIDER_LINKS_COLLECTION,
  AuthProviderLink,
  getAuthProviderLinkDocumentId,
} from './auth-provider-link';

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

  const providerMetadata = getGoogleAuthProviderMetadata();
  const externalSubjectId = idTokenPayload.sub;
  const firestore = admin.firestore();
  const linkDocumentId = getAuthProviderLinkDocumentId(
    AuthenticationProviderId.Google,
    externalSubjectId,
  );
  const linkRef = firestore.collection(AUTH_PROVIDER_LINKS_COLLECTION).doc(linkDocumentId);
  const existingLink = await linkRef.get();

  let firebaseUserId: string;
  if (existingLink.exists) {
    firebaseUserId = existingLink.data()?.firebaseUserId as string;
    await linkRef.update({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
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
      providerMetadata,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    await linkRef.set(link);
  }

  return admin.auth().createCustomToken(firebaseUserId);
}