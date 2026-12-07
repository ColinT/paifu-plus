import { OAuth2Client } from 'google-auth-library';
import { getAuth } from 'firebase-admin/auth';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import {
  AuthProviderLinkRecordPayload,
  AuthProviderLinkState,
} from './auth-provider-link-record.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';
import { GoogleOAuthIdTokenClaimsPayload } from './google-oauth-id-token-claims-payload.js';
import { AuthProviderLinkStore } from './firestore/auth-provider-link-store.js';
import { UserRecordStore } from './firestore/user-record-store.js';
import { isFirestoreAlreadyExistsError } from './firestore/firestore-error.js';
export interface GoogleSignInServiceConfiguration {
  clientId: string;
}

/** Links Google accounts to Firebase Auth users and mints custom tokens. */
export class GoogleSignInService {
  constructor(
    private readonly configuration: GoogleSignInServiceConfiguration,
    private readonly authProviderLinkStore = new AuthProviderLinkStore(),
    private readonly userRecordStore = new UserRecordStore(),
  ) {}

  async getCustomFirebaseTokenFromGoogleIdToken(idToken: string): Promise<string> {
    const externalSubjectId = await this.getGoogleSubjectId(idToken);

    const provider = AuthenticationProviderId.Google;
    const slug = AuthProviderLinkRecordPayload.slug(provider, externalSubjectId);
    const linkLookup = await this.authProviderLinkStore.lookup(slug);
    if (linkLookup.ok) {
      const existingLink = linkLookup.record;
      if (existingLink.state === AuthProviderLinkState.Active) {
        await this.authProviderLinkStore.touchUpdatedAt(slug);
        return getAuth().createCustomToken(existingLink.firebaseUserId);
      }
      if (existingLink.state === AuthProviderLinkState.Provisioning) {
        throw new ExchangeOAuthSignInError(
          ExchangeOAuthSignInErrorCode.Conflict,
          'Sign-in is already in progress for this Google account.',
        );
      }
    }

    try {
      await this.authProviderLinkStore.createProvisioning({ provider, externalSubjectId });
    } catch (error: unknown) {
      if (isFirestoreAlreadyExistsError(error)) {
        const racedLookup = await this.authProviderLinkStore.lookup(slug);
        if (racedLookup.ok && racedLookup.record.state === AuthProviderLinkState.Active) {
          await this.authProviderLinkStore.touchUpdatedAt(slug);
          return getAuth().createCustomToken(racedLookup.record.firebaseUserId);
        }
        throw new ExchangeOAuthSignInError(
          ExchangeOAuthSignInErrorCode.Conflict,
          'Sign-in is already in progress for this Google account.',
        );
      }
      throw error;
    }

    const firebaseUserId = await this.createFirebaseUser();
    await this.authProviderLinkStore.markActive(slug, firebaseUserId);
    return getAuth().createCustomToken(firebaseUserId);
  }

  private async getGoogleSubjectId(idToken: string): Promise<string> {
    const oauthClient = new OAuth2Client(this.configuration.clientId);
    const ticket = await oauthClient.verifyIdToken({
      idToken,
      audience: this.configuration.clientId,
    });
    const claims = GoogleOAuthIdTokenClaimsPayload.parse(ticket.getPayload());
    return claims.subjectId;
  }

  private async createFirebaseUser(): Promise<string> {
    const createdUser = await getAuth().createUser({});
    await this.userRecordStore.upsert(createdUser.uid);
    return createdUser.uid;
  }
}
