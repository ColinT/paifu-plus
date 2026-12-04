import { randomUUID } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { getAuth } from 'firebase-admin/auth';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import { AuthProviderLinkRecordPayload } from './auth-provider-link-record.js';
import { AuthProviderLinkState } from './auth-provider-link-state.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';
import { AuthProviderLinkStore } from './firestore/auth-provider-link-store.js';
import { isFirestoreAlreadyExistsError } from './firestore/firestore-error.js';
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

  const provider = AuthenticationProviderId.Google;
  const externalSubjectId = idTokenPayload.sub;
  const authProviderLinkStore = new AuthProviderLinkStore();
  const userRecordStore = new UserRecordStore();
  const slug = AuthProviderLinkRecordPayload.slug(provider, externalSubjectId);

  const existingLink = await authProviderLinkStore.get(slug);
  if (existingLink?.state === AuthProviderLinkState.Active) {
    await authProviderLinkStore.touchUpdatedAt(slug);
    return getAuth().createCustomToken(existingLink.firebaseUserId);
  }
  if (existingLink?.state === AuthProviderLinkState.Provisioning) {
    throw new ExchangeOAuthSignInError(
      ExchangeOAuthSignInErrorCode.Conflict,
      'Sign-in is already in progress for this Google account.',
    );
  }

  try {
    await authProviderLinkStore.createProvisioning({ provider, externalSubjectId });
  } catch (error: unknown) {
    if (isFirestoreAlreadyExistsError(error)) {
      throw new ExchangeOAuthSignInError(
        ExchangeOAuthSignInErrorCode.Conflict,
        'Sign-in is already in progress for this Google account.',
      );
    }
    throw error;
  }

  const createdUser = await getAuth().createUser({});
  const userRecord: UserRecordUpsert = { publicPlayerId: randomUUID() };
  await userRecordStore.upsert(createdUser.uid, userRecord);
  await authProviderLinkStore.markActive(slug, createdUser.uid);
  return getAuth().createCustomToken(createdUser.uid);
}
