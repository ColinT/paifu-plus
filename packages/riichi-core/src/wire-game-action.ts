import {
  DiscardSource,
  GameActionKind,
  KyokuTurnPhase,
  type GameAction,
  type GameActionCandidateTile,
  type GameActionMeldTile,
} from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import type { TileCatalog } from './tile-catalog.js';
import type { KyokuState } from './kyoku-state.js';
import type { OpenCallMeldPreviewContext } from './open-call-meld-preview-context.js';
import type { MatchRuleset } from './match-ruleset.js';
import type { PlayerOpenMeld } from './player-open-meld.js';
import type { OriginalSeat } from './seats/original-seat.js';

/** Action kinds whose wire shape carries a ruleset-computed {@link GameActionMeldTile} array. */
export type MeldFormingGameActionKind =
  | GameActionKind.Pon
  | GameActionKind.Chi
  | GameActionKind.Ankan
  | GameActionKind.Daiminkan
  | GameActionKind.Kakan;

/** The meld-forming subset of {@link TileGameAction} — input to `MatchRuleset.getGameActionMeldTiles`. */
export type MeldFormingTileGameAction = Extract<
  TileGameAction,
  { kind: MeldFormingGameActionKind }
>;

/**
 * Engine discard/claim actions with resolved {@link TileId}. `tiles` on a meld-forming kind is
 * always the player's own contributed tiles only — never the claimed discard, which stays
 * tracked separately (e.g. {@link KyokuState.lastDiscard} during a claim window). Pon needs this
 * (not just a bare kind) because a hand can hold enough matching tiles to choose between
 * distinct pairs (e.g. pon with or without a red five) — the choice must be part of the action
 * itself, not re-derived arbitrarily when applying it.
 */
export type TileGameAction =
  | {
      readonly kind: GameActionKind.Discard;
      readonly tileId: TileId;
      readonly source: DiscardSource;
    }
  | {
      readonly kind: GameActionKind.Riichi;
      readonly tileId: TileId;
      readonly source: DiscardSource;
    }
  | { readonly kind: GameActionKind.Tsumo }
  | { readonly kind: GameActionKind.Ron }
  | { readonly kind: GameActionKind.Pass }
  | { readonly kind: GameActionKind.Pon; readonly tileIds: readonly [TileId, TileId] }
  | { readonly kind: GameActionKind.Chi; readonly tileIds: readonly [TileId, TileId] }
  | {
      readonly kind: GameActionKind.Ankan;
      readonly tileIds: readonly [TileId, TileId, TileId, TileId];
    }
  | {
      readonly kind: GameActionKind.Daiminkan;
      readonly tileIds: readonly [TileId, TileId, TileId];
    }
  | { readonly kind: GameActionKind.Kakan; readonly tileId: TileId }
  | { readonly kind: GameActionKind.DeclareTenpai }
  | { readonly kind: GameActionKind.DeclareNoten }
  | { readonly kind: GameActionKind.Kyuushu };

/** True for the action kinds whose wire shape carries ruleset-computed {@link GameActionMeldTile}s. */
export function isMeldFormingTileGameAction(
  action: TileGameAction,
): action is MeldFormingTileGameAction {
  return (
    action.kind === GameActionKind.Pon ||
    action.kind === GameActionKind.Chi ||
    action.kind === GameActionKind.Ankan ||
    action.kind === GameActionKind.Daiminkan ||
    action.kind === GameActionKind.Kakan
  );
}

/**
 * Builds {@link GameActionCandidateTile}s for a seat at its current state: every concealed tile
 * tagged not-called, plus — only during a claim window, where a meld-forming action would be
 * responding to someone else's discard — that discard tagged called. Self-initiated meld
 * actions (ankan, kakan) naturally get no called entry, since nothing was claimed.
 */
export function getGameActionCandidateTilesForSeat(
  kyoku: KyokuState,
  seat: OriginalSeat,
): readonly GameActionCandidateTile[] {
  const candidateTiles: GameActionCandidateTile[] = kyoku.players[seat].concealedTileIds.map(
    (tileId) => ({
      tileId,
      isCalledTile: false,
    }),
  );
  if (kyoku.phase === KyokuTurnPhase.ClaimWindow) {
    candidateTiles.push({ tileId: kyoku.lastDiscard.tileId, isCalledTile: true });
  }
  return candidateTiles;
}

/**
 * The player's own contributed tile ids (every wire tile not tagged called), asserted to be
 * exactly `expectedCount` long. The wire parser only guarantees the *total* `tiles` length per
 * kind (e.g. 3 for Pon) — not how many of those are tagged called, since that depends on the
 * ruleset's `getGameActionMeldTiles` tagging exactly the right number. Throwing here, instead of
 * trusting a non-null assertion per slot, surfaces that distinct invariant by name if it's ever
 * violated, rather than silently turning a missing tile into a bogus `TileId`.
 */
function getNonCalledMeldTileIds(
  catalog: TileCatalog,
  tiles: readonly GameActionMeldTile[],
  kind: GameActionKind,
  expectedCount: 2,
): readonly [TileId, TileId];
function getNonCalledMeldTileIds(
  catalog: TileCatalog,
  tiles: readonly GameActionMeldTile[],
  kind: GameActionKind,
  expectedCount: 3,
): readonly [TileId, TileId, TileId];
function getNonCalledMeldTileIds(
  catalog: TileCatalog,
  tiles: readonly GameActionMeldTile[],
  kind: GameActionKind,
  expectedCount: 4,
): readonly [TileId, TileId, TileId, TileId];
function getNonCalledMeldTileIds(
  catalog: TileCatalog,
  tiles: readonly GameActionMeldTile[],
  kind: GameActionKind,
  expectedCount: number,
): readonly TileId[] {
  const nonCalledTileIds = tiles
    .filter((tile) => !tile.isCalledTile)
    .map((tile) => catalog.getTileIdInCatalog(tile.tileId));
  if (nonCalledTileIds.length !== expectedCount) {
    throw new Error(
      `expected ${expectedCount} non-called meld tiles for a "${kind}" action, found ${nonCalledTileIds.length}`,
    );
  }
  return nonCalledTileIds;
}

export function gameActionFromWire(catalog: TileCatalog, action: GameAction): TileGameAction {
  switch (action.kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return {
        kind: action.kind,
        tileId: catalog.getTileIdInCatalog(action.tileId),
        source: action.source,
      };
    case GameActionKind.Kakan: {
      const addedTiles = action.tiles.filter((tile) => tile.isAddedTile);
      if (addedTiles.length !== 1) {
        throw new Error(
          `expected exactly 1 added tile for a "${action.kind}" action, found ${addedTiles.length}`,
        );
      }
      return { kind: action.kind, tileId: catalog.getTileIdInCatalog(addedTiles[0]!.tileId) };
    }
    case GameActionKind.Pon:
    case GameActionKind.Chi:
      return {
        kind: action.kind,
        tileIds: getNonCalledMeldTileIds(catalog, action.tiles, action.kind, 2),
      };
    case GameActionKind.Daiminkan:
      return {
        kind: action.kind,
        tileIds: getNonCalledMeldTileIds(catalog, action.tiles, action.kind, 3),
      };
    case GameActionKind.Ankan:
      return {
        kind: action.kind,
        tileIds: getNonCalledMeldTileIds(catalog, action.tiles, action.kind, 4),
      };
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
    case GameActionKind.DeclareTenpai:
    case GameActionKind.DeclareNoten:
    case GameActionKind.Kyuushu:
      return { kind: action.kind };
  }
}

/** Converts non-meld-forming domain actions to wire actions — no ruleset input needed. */
export function tileGameActionToGameAction(
  action: Exclude<TileGameAction, { kind: MeldFormingGameActionKind }>,
): GameAction {
  switch (action.kind) {
    case GameActionKind.Discard:
    case GameActionKind.Riichi:
      return { kind: action.kind, tileId: action.tileId, source: action.source };
    case GameActionKind.Tsumo:
    case GameActionKind.Ron:
    case GameActionKind.Pass:
    case GameActionKind.DeclareTenpai:
    case GameActionKind.DeclareNoten:
    case GameActionKind.Kyuushu:
      return { kind: action.kind };
  }
}

/**
 * Converts a meld-forming domain action (Pon, Chi, Ankan, Daiminkan, Kakan) to its wire shape by
 * asking the ruleset which of `candidateTiles` it uses and how each resulting tile should be
 * shown to other players — see {@link MatchRuleset.getGameActionMeldTiles}.
 */
export function tileGameActionToGameActionWithMeldTiles(
  action: MeldFormingTileGameAction,
  ruleset: MatchRuleset,
  candidateTiles: readonly GameActionCandidateTile[],
  existingMelds: readonly PlayerOpenMeld[],
  meldPreviewContext: OpenCallMeldPreviewContext,
): GameAction {
  return {
    kind: action.kind,
    tiles: ruleset.getGameActionMeldTiles(
      action,
      candidateTiles,
      existingMelds,
      meldPreviewContext,
    ),
  };
}
