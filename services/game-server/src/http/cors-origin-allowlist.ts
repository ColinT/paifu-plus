export function isCorsOriginAllowlisted(requestOrigin: string, allowlistCsv: string): boolean {
  const allowlist = allowlistCsv
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return allowlist.includes(requestOrigin);
}
