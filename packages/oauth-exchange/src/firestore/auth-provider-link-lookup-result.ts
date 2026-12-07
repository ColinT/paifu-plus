import type { AuthProviderLinkRecord } from '../auth-provider-link-record.js';

export type AuthProviderLinkLookupOk = {
  readonly ok: true;
  readonly record: AuthProviderLinkRecord;
};

export type AuthProviderLinkLookupMiss = {
  readonly ok: false;
};

export type AuthProviderLinkLookupResult = AuthProviderLinkLookupOk | AuthProviderLinkLookupMiss;
