import type { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { parseRecordOrThrow, parseStringFromEnumOrThrow, parseStringOrThrow } from '@paifu/http';
import { AuthenticationProviderId } from './authentication-provider-id.js';
import { AuthProviderLinkState } from './auth-provider-link-state.js';
import { buildAuthProviderLinkSlug } from './auth-provider-link.js';
import { parseFieldValueOrTimestampOrThrow } from './firestore-parse-utilities.js';

interface AuthProviderLinkBase {
  provider: AuthenticationProviderId;
  externalSubjectId: string;
  createdAt: FieldValue | Timestamp;
  updatedAt: FieldValue | Timestamp;
}

export interface AuthProviderLinkProvisioningRecord extends AuthProviderLinkBase {
  state: AuthProviderLinkState.Provisioning;
}

export interface AuthProviderLinkActiveRecord extends AuthProviderLinkBase {
  state: AuthProviderLinkState.Active;
  firebaseUserId: string;
}

export type AuthProviderLinkRecord =
  AuthProviderLinkProvisioningRecord | AuthProviderLinkActiveRecord;

/** Fields required to create a provisioning `authProviderLinks` document. */
export type AuthProviderLinkProvisioningCreate = Readonly<{
  provider: AuthenticationProviderId;
  externalSubjectId: string;
}>;

export class AuthProviderLinkRecordPayload {
  private constructor() {}

  static slug(provider: AuthenticationProviderId, externalSubjectId: string): string {
    return buildAuthProviderLinkSlug(provider, externalSubjectId);
  }

  static parseFirestore(raw: unknown): AuthProviderLinkRecord {
    const data = parseRecordOrThrow(raw, 'Auth provider link must be a plain object');
    const provider = parseStringFromEnumOrThrow(
      data['provider'],
      AuthenticationProviderId,
      'Auth provider link field "provider" must be a known authentication provider',
    );
    const externalSubjectId = parseStringOrThrow(
      data['externalSubjectId'],
      'Auth provider link field "externalSubjectId" must be a string',
    );
    const createdAt = parseFieldValueOrTimestampOrThrow(
      data['createdAt'],
      'Auth provider link field "createdAt" must be a Firestore timestamp',
    );
    const updatedAt = parseFieldValueOrTimestampOrThrow(
      data['updatedAt'],
      'Auth provider link field "updatedAt" must be a Firestore timestamp',
    );
    const state = parseStringFromEnumOrThrow(
      data['state'],
      AuthProviderLinkState,
      'Auth provider link field "state" must be provisioning or active',
    );

    if (state === AuthProviderLinkState.Active) {
      const firebaseUserId = parseStringOrThrow(
        data['firebaseUserId'],
        'Active auth provider link field "firebaseUserId" must be a string',
      ).trim();
      if (!firebaseUserId) {
        throw new Error('Active auth provider link field "firebaseUserId" must be non-empty');
      }
      return {
        state: AuthProviderLinkState.Active,
        provider,
        externalSubjectId,
        firebaseUserId,
        createdAt,
        updatedAt,
      };
    }

    return {
      state: AuthProviderLinkState.Provisioning,
      provider,
      externalSubjectId,
      createdAt,
      updatedAt,
    };
  }

  /** Legacy documents written before `state` existed. */
  static parseFirestoreLenient(raw: unknown): AuthProviderLinkRecord | null {
    if (raw === undefined) {
      return null;
    }
    try {
      return AuthProviderLinkRecordPayload.parseFirestore(raw);
    } catch {
      const data = parseRecordOrThrow(raw, 'Auth provider link must be a plain object');
      if (typeof data['externalSubjectId'] !== 'string') {
        return null;
      }
      const provider = data['provider'] as AuthenticationProviderId;
      const createdAt = parseFieldValueOrTimestampOrThrow(
        data['createdAt'],
        'Auth provider link field "createdAt" must be a Firestore timestamp',
      );
      const updatedAt = parseFieldValueOrTimestampOrThrow(
        data['updatedAt'],
        'Auth provider link field "updatedAt" must be a Firestore timestamp',
      );
      const firebaseUserId = data['firebaseUserId'];
      if (typeof firebaseUserId === 'string' && firebaseUserId) {
        return {
          state: AuthProviderLinkState.Active,
          provider,
          externalSubjectId: data['externalSubjectId'],
          firebaseUserId,
          createdAt,
          updatedAt,
        };
      }
      return {
        state: AuthProviderLinkState.Provisioning,
        provider,
        externalSubjectId: data['externalSubjectId'],
        createdAt,
        updatedAt,
      };
    }
  }
}
