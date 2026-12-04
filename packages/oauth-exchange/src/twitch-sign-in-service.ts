import { randomUUID } from 'node:crypto';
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
import type { UserRecordUpsert } from './user-record.js';
import { isTwitchUserAllowlisted } from './twitch-user-allowlist.js';

const TWITCH_VALIDATE_URL = 'https://id.twitch.tv/oauth2/validate';

interface TwitchValidateResponse {
  user_id?: string;
}

export interface TwitchSignInServiceConfiguration {
  twitchOauthUserAllowlist: string;
}

/** Links Twitch accounts to Firebase Auth users and mints custom tokens. */
export class TwitchSignInService {
  constructor(
    private readonly configuration: TwitchSignInServiceConfiguration,
    private readonly authProviderLinkStore = new AuthProviderLinkStore(),
    private readonly userRecordStore = new UserRecordStore(),
  ) {}

  async getCustomFirebaseTokenFromTwitchAccessToken(twitchAccessToken: string): Promise<string> {
    const externalSubjectId = await this.resolveTwitchUserId(twitchAccessToken);
    if (!isTwitchUserAllowlisted(externalSubjectId, this.configuration.twitchOauthUserAllowlist)) {
      throw new ExchangeOAuthSignInError(
        ExchangeOAuthSignInErrorCode.PermissionDenied,
        'Sign-in is limited to invited players.',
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

    const firebaseUserId = await this.createFirebasePlayer();
    await this.authProviderLinkStore.markActive(slug, firebaseUserId);
    return getAuth().createCustomToken(firebaseUserId);
  }

  private async resolveTwitchUserId(twitchAccessToken: string): Promise<string> {
    const validateResponse = await fetch(TWITCH_VALIDATE_URL, {
      headers: { Authorization: `OAuth ${twitchAccessToken}` },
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
    return externalSubjectId;
  }

  private async createFirebasePlayer(): Promise<string> {
    const createdUser = await getAuth().createUser({});
    const userRecord: UserRecordUpsert = { publicPlayerId: randomUUID() };
    await this.userRecordStore.upsert(createdUser.uid, userRecord);
    return createdUser.uid;
  }
}
