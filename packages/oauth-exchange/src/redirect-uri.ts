export const DEFAULT_OAUTH_REDIRECT_URI_ALLOWLIST = [
  'http://localhost:4200/auth/callback/google',
  'https://red-dragons-riichi-mahjong.web.app/auth/callback/google',
  'https://red-dragons-riichi-mahjong.firebaseapp.com/auth/callback/google',
].join(',');

export function isRedirectUriAllowed(redirectUri: string, allowlistCsv: string): boolean {
  const allowlist = allowlistCsv
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return allowlist.includes(redirectUri);
}
