import type { TileId } from '@paifu/tiles';

/**
 * One tile in a meld-forming {@link GameAction}'s (Pon, Chi, Ankan, Daiminkan, Kakan) wire
 * `tiles` array — the concrete shape of that resulting meld, so the client never has to
 * reconstruct it. `isConcealedFromOtherPlayers` varies by ruleset and meld kind: standard riichi
 * ankan shows 2 of its 4 tiles face-down to other players, while some Chinese rulesets show 0 of
 * 4 — the ruleset that produced this action decides, never shared/generic code.
 */
export type GameActionMeldTile = {
  readonly tileId: TileId;
  /** The tile that was discarded and is being called, if any (e.g. false for every ankan tile). */
  readonly isCalledTile: boolean;
  /**
   * Kakan's newly-added (4th) tile — the only tile in any meld-forming action where this is
   * `true`; false for every tile of every other kind, and for kakan's embedded-pon tiles.
   */
  readonly isAddedTile: boolean;
  readonly isConcealedFromOtherPlayers: boolean;
};

/**
 * Input to {@link MatchRuleset.getGameActionMeldTiles}: the tiles a meld-forming action could
 * draw from (a seat's concealed hand, plus the claimed discard when there is one), each tagged
 * with whether it is the called tile — not yet decorated with the ruleset's concealment call.
 */
export type GameActionCandidateTile = {
  readonly tileId: TileId;
  readonly isCalledTile: boolean;
};
