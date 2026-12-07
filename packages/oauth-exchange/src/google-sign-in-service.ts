import { OAuth2Client } from 'google-auth-library';
import { getAuth } from 'firebase-admin/auth';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import { AuthProviderLinkRecordPayload } from './auth-provider-link-record.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';
import { GoogleOAuthIdTokenClaimsPayload } from './google-oauth-id-token-claims-payload.js';
import { getCustomTokenForAuthProviderLink } from './auth-provider-link-sign-in-helpers.js';
import {
  AuthProviderLinkNotFoundError,
  AuthProviderLinkStore,
} from './firestore/auth-provider-link-store.js';
import { UserRecordStore } from './firestore/user-record-store.js';
import { DEFAULT_DISPLAY_NAME } from './user-record.js';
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
    const signInInProgressMessage = 'Sign-in is already in progress for this Google account.';
    try {
      const existingLink = await this.authProviderLinkStore.get(slug);
      return await getCustomTokenForAuthProviderLink(
        this.authProviderLinkStore,
        this.userRecordStore,
        slug,
        existingLink,
        signInInProgressMessage,
      );
    } catch (error: unknown) {
      if (!(error instanceof AuthProviderLinkNotFoundError)) {
        throw error;
      }
    }

    try {
      await this.authProviderLinkStore.createProvisioning({ provider, externalSubjectId });
    } catch (error: unknown) {
      if (isFirestoreAlreadyExistsError(error)) {
        try {
          const racedLink = await this.authProviderLinkStore.get(slug);
          return await getCustomTokenForAuthProviderLink(
            this.authProviderLinkStore,
            this.userRecordStore,
            slug,
            racedLink,
            signInInProgressMessage,
          );
        } catch (raceError: unknown) {
          if (raceError instanceof AuthProviderLinkNotFoundError) {
            throw new ExchangeOAuthSignInError(
              ExchangeOAuthSignInErrorCode.Conflict,
              signInInProgressMessage,
            );
          }
          throw raceError;
        }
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
    const createdUser = await getAuth().createUser({ displayName: DEFAULT_DISPLAY_NAME });
    await this.userRecordStore.upsert(createdUser.uid);
    return createdUser.uid;
  }
}
