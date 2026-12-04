export function parseCorsOriginAllowlist(allowlistCsv: string): string[] {
  return allowlistCsv
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function resolveAllowedCorsOrigin(
  requestOrigin: string,
  allowlistCsv: string,
): string | null {
  return parseCorsOriginAllowlist(allowlistCsv).includes(requestOrigin) ? requestOrigin : null;
}
