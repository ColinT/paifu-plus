import { createHmac, timingSafeEqual } from 'node:crypto';
import { parseNonEmptyTrimmedStringOrThrow } from '@paifu/http';

/** Public handle for invites and search (`users.publicUserId`), not the Firebase Auth uid. */
export type PublicUserId = string;

const CROCKFORD_BASE32_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const PUBLIC_USER_ID_BODY_LENGTH = 12;
const PUBLIC_USER_ID_GROUP_LENGTH = 4;

export interface PublicUserIdServiceConfiguration {
  /** Server secret; HMAC prevents guessing public ids from known Firebase uids. */
  pepper: string;
}

export class PublicUserIdService {
  constructor(private readonly configuration: PublicUserIdServiceConfiguration) {}

  /** Deterministic, non-reversible public id for a Firebase Auth uid. */
  getPublicUserId(firebaseUserId: string): PublicUserId {
    const digest = createHmac('sha256', this.configuration.pepper)
      .update(firebaseUserId, 'utf8')
      .digest();
    const crockfordBody = encodeHmacDigestAsCrockfordBody(digest, PUBLIC_USER_ID_BODY_LENGTH);
    return formatGroupedPublicUserId(crockfordBody);
  }

  verify(firebaseUserId: string, publicUserId: PublicUserId): boolean {
    const expected = this.getPublicUserId(firebaseUserId);
    const actual = PublicUserIdService.parseFormattedPublicUserId(publicUserId);
    if (expected.length !== actual.length) {
      return false;
    }
    return timingSafeEqual(Buffer.from(expected), Buffer.from(actual));
  }

  /** Validates stored/wire formatting (grouped Crockford base-32). */
  static parseFormattedPublicUserId(raw: unknown): PublicUserId {
    const trimmed = parseNonEmptyTrimmedStringOrThrow(
      raw,
      'Public user id must be a non-empty string',
    );
    const body = trimmed.replaceAll('-', '').toUpperCase();
    if (body.length !== PUBLIC_USER_ID_BODY_LENGTH) {
      throw new Error(
        `Public user id must be ${PUBLIC_USER_ID_BODY_LENGTH} Crockford base-32 characters`,
      );
    }
    for (const character of body) {
      if (!CROCKFORD_BASE32_ALPHABET.includes(character)) {
        throw new Error('Public user id must use Crockford base-32 (no I, L, O, or U)');
      }
    }
    return formatGroupedPublicUserId(body);
  }
}

function encodeHmacDigestAsCrockfordBody(digest: Buffer, length: number): string {
  let pendingBits = 0;
  let pendingBitCount = 0;
  let body = '';

  for (const byte of digest) {
    pendingBits = (pendingBits << 8) | byte;
    pendingBitCount += 8;
    while (pendingBitCount >= 5 && body.length < length) {
      pendingBitCount -= 5;
      const alphabetIndex = (pendingBits >> pendingBitCount) & 31;
      body += CROCKFORD_BASE32_ALPHABET[alphabetIndex]!;
    }
    if (body.length >= length) {
      break;
    }
  }

  return body;
}

function formatGroupedPublicUserId(body: string): PublicUserId {
  const groups: string[] = [];
  for (let index = 0; index < PUBLIC_USER_ID_BODY_LENGTH; index += PUBLIC_USER_ID_GROUP_LENGTH) {
    groups.push(body.slice(index, index + PUBLIC_USER_ID_GROUP_LENGTH));
  }
  return groups.join('-');
}
