const TWITCH_USER_ID_PATTERN = /^\d+$/;

function parseTwitchUserAllowlist(allowlistCsv: string): Set<string> {
  const ids = new Set<string>();
  for (const entry of allowlistCsv.split(',')) {
    const trimmed = entry.trim();
    if (trimmed && TWITCH_USER_ID_PATTERN.test(trimmed)) {
      ids.add(trimmed);
    }
  }
  return ids;
}

export function isTwitchUserAllowlisted(twitchUserId: string, allowlistCsv: string): boolean {
  const normalizedUserId = twitchUserId.trim();
  if (!TWITCH_USER_ID_PATTERN.test(normalizedUserId)) {
    return false;
  }
  const allowlist = parseTwitchUserAllowlist(allowlistCsv);
  if (allowlist.size === 0) {
    return false;
  }
  return allowlist.has(normalizedUserId);
}
