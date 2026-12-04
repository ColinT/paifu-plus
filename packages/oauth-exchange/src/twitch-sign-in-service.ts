import { getAuth } from 'firebase-admin/auth';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import { AuthProviderLinkRecordPayload } from './auth-provider-link-record.js';
import { AuthProviderLinkState } from './auth-provider-link-state.js';
import {
  ExchangeOAuthSignInError,
  ExchangeOAuthSignInErrorCode,
} from './exchange-oauth-sign-in-error.js';
import { AuthProviderLinkStore } from './firestore/auth-provider-link-store.js';
import { UserRecordStore } from './firestore/user-record-store.js';
import { isFirestoreAlreadyExistsError } from './firestore/firestore-error.js';
import { PublicUserIdService } from './public-user-id-service.js';
import { TwitchOAuthValidateResponsePayload } from './twitch-oauth-validate-response-payload.js';
import { isTwitchUserAllowlisted } from './twitch-user-allowlist.js';

const TWITCH_VALIDATE_URL = 'https://id.twitch.tv/oauth2/validate';

export interface TwitchSignInServiceConfiguration {
  twitchOauthUserAllowlist: string;
  publicUserIdPepper: string;
}

/** Links Twitch accounts to Firebase Auth users and mints custom tokens. */
export class TwitchSignInService {
  private readonly userRecordStore: UserRecordStore;

  constructor(
    private readonly configuration: TwitchSignInServiceConfiguration,
    private readonly authProviderLinkStore = new AuthProviderLinkStore(),
    userRecordStore?: UserRecordStore,
  ) {
    this.userRecordStore =
      userRecordStore ??
      new UserRecordStore(new PublicUserIdService({ pepper: configuration.publicUserIdPepper }));
  }

  async getCustomFirebaseTokenFromTwitchAccessToken(twitchAccessToken: string): Promise<string> {
    const externalSubjectId = await this.getTwitchUserId(twitchAccessToken);
    if (!isTwitchUserAllowlisted(externalSubjectId, this.configuration.twitchOauthUserAllowlist)) {
      throw new ExchangeOAuthSignInError(
        ExchangeOAuthSignInErrorCode.PermissionDenied,
        'Sign-in is limited to invited users.',
      );
    }

    const provider = AuthenticationProviderId.Twitch;
    const slug = AuthProviderLinkRecordPayload.slug(provider, externalSubjectId);
    const existingLink = await this.authProviderLinkStore.get(slug);

    if (existingLink?.state === AuthProviderLinkState.Active) {
      await this.authProviderLinkStore.touchUpdatedAt(slug);
      return getAuth().createCustomToken(existingLink.firebaseUserId);
    }

    if (existingLink?.state === AuthProviderLinkState.Provisioning) {
      throw new ExchangeOAuthSignInError(
        ExchangeOAuthSignInErrorCode.Conflict,
        'Sign-in is already in progress for this Twitch account.',
      );
    }

    try {
      await this.authProviderLinkStore.createProvisioning({ provider, externalSubjectId });
    } catch (error: unknown) {
      if (isFirestoreAlreadyExistsError(error)) {
        const racedLink = await this.authProviderLinkStore.get(slug);
        if (racedLink?.state === AuthProviderLinkState.Active) {
          await this.authProviderLinkStore.touchUpdatedAt(slug);
          return getAuth().createCustomToken(racedLink.firebaseUserId);
        }
        throw new ExchangeOAuthSignInError(
          ExchangeOAuthSignInErrorCode.Conflict,
          'Sign-in is already in progress for this Twitch account.',
        );
      }
      throw error;
    }

    const firebaseUserId = await this.createFirebaseUser();
    await this.authProviderLinkStore.markActive(slug, firebaseUserId);
    return getAuth().createCustomToken(firebaseUserId);
  }

  private async getTwitchUserId(twitchAccessToken: string): Promise<string> {
    const validateResponse = await fetch(TWITCH_VALIDATE_URL, {
      headers: { Authorization: `OAuth ${twitchAccessToken}` },
    });
    if (!validateResponse.ok) {
      const detail = await validateResponse.text();
      throw new Error(`Twitch token validation failed (${validateResponse.status}): ${detail}`);
    }
    const validatePayload = TwitchOAuthValidateResponsePayload.parse(await validateResponse.json());
    return validatePayload.userId;
  }

  private async createFirebaseUser(): Promise<string> {
    const createdUser = await getAuth().createUser({});
    await this.userRecordStore.upsert(createdUser.uid);
    return createdUser.uid;
  }
}
