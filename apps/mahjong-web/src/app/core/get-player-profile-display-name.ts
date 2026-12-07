import { HttpHeader } from '@paifu/http';

export async function getPlayerProfileDisplayName(
  authExchangeBaseUrl: string,
  idToken: string,
): Promise<string | null> {
  const response = await fetch(`${authExchangeBaseUrl}/v1/player-profile`, {
    headers: { [HttpHeader.Authorization]: `Bearer ${idToken}` },
  });
  if (!response.ok) {
    return null;
  }
  const body: unknown = await response.json();
  if (
    typeof body !== 'object' ||
    body === null ||
    typeof (body as { displayName?: unknown }).displayName !== 'string'
  ) {
    return null;
  }
  return (body as { displayName: string }).displayName;
}
