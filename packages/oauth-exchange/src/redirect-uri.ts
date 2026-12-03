export function isRedirectUriAllowed(redirectUri: string, allowlistCsv: string): boolean {
  const allowlist = allowlistCsv
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return allowlist.includes(redirectUri);
}
