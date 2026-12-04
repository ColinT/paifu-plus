export function parseCorsOriginAllowlist(allowlistCsv: string): string[] {
  return allowlistCsv
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function resolveAllowedCorsOrigin(
  requestOrigin: string | undefined,
  allowlistCsv: string,
): string | null {
  if (!requestOrigin) {
    return null;
  }
  const trimmedOrigin = requestOrigin.trim();
  if (!trimmedOrigin) {
    return null;
  }
  return parseCorsOriginAllowlist(allowlistCsv).includes(trimmedOrigin) ? trimmedOrigin : null;
}
