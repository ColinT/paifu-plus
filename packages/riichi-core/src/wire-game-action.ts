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
import type { MatchRuleset } from './match-ruleset.js';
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
  | { readonly kind: GameActionKind.Pon; readonly tiles: readonly [TileId, TileId] }
  | { readonly kind: GameActionKind.Chi; readonly tiles: readonly [TileId, TileId] }
  | {
      readonly kind: GameActionKind.Ankan;
      readonly tiles: readonly [TileId, TileId, TileId, TileId];
    }
  | { readonly kind: GameActionKind.Daiminkan; readonly tiles: readonly [TileId, TileId, TileId] }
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
  const candidateTiles: GameActionCandidateTile[] = kyoku.players[seat].concealed.map((tileId) => ({
    tileId,
    isCalledTile: false,
  }));
  if (kyoku.phase === KyokuTurnPhase.ClaimWindow) {
    candidateTiles.push({ tileId: kyoku.lastDiscard.tileId, isCalledTile: true });
  }
  return candidateTiles;
}

function resolveNonCalledMeldTileIds(
  catalog: TileCatalog,
  tiles: readonly GameActionMeldTile[],
): TileId[] {
  return tiles
    .filter((tile) => !tile.isCalledTile)
    .map((tile) => catalog.getTileIdInCatalog(tile.tileId));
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
      const [addedTile] = action.tiles;
      return { kind: action.kind, tileId: catalog.getTileIdInCatalog(addedTile!.tileId) };
    }
    case GameActionKind.Pon:
    case GameActionKind.Chi: {
      const [first, second] = resolveNonCalledMeldTileIds(catalog, action.tiles);
      return { kind: action.kind, tiles: [first!, second!] };
    }
    case GameActionKind.Daiminkan: {
      const [first, second, third] = resolveNonCalledMeldTileIds(catalog, action.tiles);
      return { kind: action.kind, tiles: [first!, second!, third!] };
    }
    case GameActionKind.Ankan: {
      const [first, second, third, fourth] = resolveNonCalledMeldTileIds(catalog, action.tiles);
      return { kind: action.kind, tiles: [first!, second!, third!, fourth!] };
    }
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
): GameAction {
  return { kind: action.kind, tiles: ruleset.getGameActionMeldTiles(action, candidateTiles) };
}
