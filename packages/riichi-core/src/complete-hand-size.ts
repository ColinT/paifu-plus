import { MeldKind, type Meld } from '@paifu/game-protocol';

/** Standard riichi kan kinds — each holds four tiles instead of three. */
function isStandardKanMeld(meld: Meld): boolean {
  return (
    meld.kind === MeldKind.Ankan || meld.kind === MeldKind.Daiminkan || meld.kind === MeldKind.Kakan
  );
}

/**
 * Complete hand size for rulesets whose only hand-growing meld kind is a standard riichi kan
 * (ankan, daiminkan, kakan) — one extra tile per kan called, beyond `normalHandSize`. Rulesets
 * with other hand-growing meld kinds (e.g. Chinese flowers, sanma kita) implement their own
 * {@link MatchRuleset.getCompleteHandSizeForMelds} instead of reusing this helper.
 */
export function getStandardKanCompleteHandSizeForMelds(
  normalHandSize: number,
  melds: readonly Meld[],
): number {
  const kanCount = melds.filter(isStandardKanMeld).length;
  return normalHandSize + kanCount;
}
