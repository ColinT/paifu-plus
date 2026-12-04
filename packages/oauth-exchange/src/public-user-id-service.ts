import { randomBytes } from 'node:crypto';
import { parseNonEmptyTrimmedStringOrThrow } from '@paifu/parse';

/** Public handle for invites and search (`users.publicUserId`), not the Firebase Auth uid. */
export type PublicUserId = string;

const CROCKFORD_BASE32_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const PUBLIC_USER_ID_BODY_LENGTH = 12;
const PUBLIC_USER_ID_GROUP_LENGTH = 4;

/** Generates and validates human-friendly public user ids (independent of Firebase Auth uids). */
export class PublicUserIdService {
  createPublicUserId(): PublicUserId {
    const body = generateRandomCrockfordBody(PUBLIC_USER_ID_BODY_LENGTH);
    return formatGroupedPublicUserId(body);
  }

  /** Validates stored/wire formatting (grouped Crockford base-32). */
  parseFormattedPublicUserId(raw: unknown): PublicUserId {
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

function generateRandomCrockfordBody(length: number): string {
  const bytes = randomBytes(length);
  let body = '';
  for (const byte of bytes) {
    body += CROCKFORD_BASE32_ALPHABET[byte % CROCKFORD_BASE32_ALPHABET.length]!;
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
