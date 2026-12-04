import { createStringSet } from '@paifu/http';

export enum AuthenticationProviderId {
  Google = 'google',
  Twitch = 'twitch',
}

/** Every {@link AuthenticationProviderId} wire value (kept in sync with the enum). */
export const AUTHENTICATION_PROVIDER_IDS = Object.values(
  AuthenticationProviderId,
) as AuthenticationProviderId[];

export const AUTHENTICATION_PROVIDER_ID_SET = createStringSet(...AUTHENTICATION_PROVIDER_IDS);
