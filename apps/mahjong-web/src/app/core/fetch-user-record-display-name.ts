import { parseRecordOrThrow, parseStringOrThrow } from '@paifu/parse';

export async function fetchUserRecordDisplayName(
  authExchangeBaseUrl: string,
  idToken: string,
): Promise<string> {
  const response = await fetch(`${authExchangeBaseUrl.replace(/\/$/, '')}/v1/user-record`, {
    headers: { Authorization: `Bearer ${idToken}` },
  });
  if (!response.ok) {
    throw new Error(`User record request failed (${response.status})`);
  }
  const record = parseRecordOrThrow(
    await response.json(),
    'User record response must be an object',
  );
  return parseStringOrThrow(
    record['displayName'],
    'User record field "displayName" must be a string',
  );
}
