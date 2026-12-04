import { randomBytes } from 'node:crypto';
import { parseNonEmptyTrimmedStringOrThrow } from '@paifu/http';

/** Public handle for invites and search (`users.publicUserId`), not the Firebase Auth uid. */
export type PublicUserId = string;

const CROCKFORD_BASE32_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const PUBLIC_USER_ID_BODY_LENGTH = 12;
const PUBLIC_USER_ID_GROUP_LENGTH = 4;

export class PublicUserIdPayload {
  private constructor() {}

  /** Generates a readable id such as `K7M9-P2X4-R8TN`. */
  static create(): PublicUserId {
    const body = PublicUserIdPayload.randomBody();
    return PublicUserIdPayload.formatBody(body);
  }

  static parse(raw: unknown): PublicUserId {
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
    return PublicUserIdPayload.formatBody(body);
  }

  private static randomBody(): string {
    const bytes = randomBytes(PUBLIC_USER_ID_BODY_LENGTH);
    let body = '';
    for (const byte of bytes) {
      body += CROCKFORD_BASE32_ALPHABET[byte % CROCKFORD_BASE32_ALPHABET.length]!;
    }
    return body;
  }

  private static formatBody(body: string): PublicUserId {
    const groups: string[] = [];
    for (let index = 0; index < PUBLIC_USER_ID_BODY_LENGTH; index += PUBLIC_USER_ID_GROUP_LENGTH) {
      groups.push(body.slice(index, index + PUBLIC_USER_ID_GROUP_LENGTH));
    }
    return groups.join('-');
  }
}
