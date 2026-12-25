import { describe, expect, it } from 'vitest';
import {
  DiscardSource,
  GameActionKind,
  KyokuTurnPhase,
  LatestDiscardOrCallLocationKind,
  MeldKind,
  MeldedTileOrigin,
  PlayerRiichiDeclaration,
} from '@paifu/game-protocol';
import { createKyokuPlayers, createWall, OriginalSeat, type KyokuState } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { drawDiscardDemoRuleset } from '../src/draw-discard/draw-discard-ruleset.js';
import { getLegalDiscardActions } from '../src/draw-discard/draw-discard-replay.js';

describe('kuikae discard restriction', () => {
  it('forbids discarding tiles from an alternate chi after calling chi on a 5', () => {
    const calledTileId = TileId.Man5;
    const chiHandTiles: readonly [TileId, TileId] = [TileId.Man6, TileId.Man7];
    const forbiddenAlternateTiles = [TileId.Man3, TileId.Man4];
    const allowedDiscard = TileId.Pin1;

    const players = createKyokuPlayers((originalSeat) => ({
      originalSeat,
      playerId: '',
      displayName: '',
      score: 25_000,
      concealedTileIds:
        originalSeat === OriginalSeat.South
          ? [allowedDiscard, ...forbiddenAlternateTiles, ...chiHandTiles]
          : [],
      melds: [],
      discards: [],
      lastDrawnTile: null,
      riichiDeclaration: PlayerRiichiDeclaration.None,
    }));

    const south = players[OriginalSeat.South];
    south.melds.push({
      kind: MeldKind.Chi,
      tiles: [
        {
          origin: MeldedTileOrigin.FromDiscard,
          tileId: calledTileId,
          isTsumogiri: false,
          fromOriginalSeat: OriginalSeat.East,
        },
        { origin: MeldedTileOrigin.FromHand, tileId: chiHandTiles[0] },
        { origin: MeldedTileOrigin.FromHand, tileId: chiHandTiles[1] },
      ],
    });
    removeTilesFromHand(south.concealedTileIds, chiHandTiles);

    const state: KyokuState = {
      tileCatalog: drawDiscardDemoRuleset.tileset.catalog,
      chiitoitsuMode: drawDiscardDemoRuleset.chiitoitsuMode,
      round: 0,
      honba: 0,
      riichiSticks: 0,
      dealerOriginalSeat: OriginalSeat.East,
      diceRoll: [1, 1],
      players,
      wall: createWall([TileId.Pin9], {
        brokenOriginalSeat: OriginalSeat.East,
        stackIndexFromPlayerRight: 0,
      }),
      deadWallTileIds: [],
      rulesetSpecialWallSlots: {},
      doraIndicatorTileIds: [],
      uraIndicatorTileIds: [],
      claimPasses: new Set(),
      claimWindowCalls: new Map(),
      pendingClaims: [],
      riichiDeclaredThisTurnOriginalSeat: null,
      ippatsuEligibleOriginalSeat: null,
      phase: KyokuTurnPhase.Discard,
      turnOriginalSeat: OriginalSeat.South,
      latestDiscardOrCall: {
        kind: LatestDiscardOrCallLocationKind.Meld,
        seat: OriginalSeat.South,
        isKan: false,
      },
    };

    const legal = getLegalDiscardActions(state, OriginalSeat.South);
    const discardTileIds = legal
      .filter((action) => action.kind === GameActionKind.Discard)
      .map((action) => action.tileId);

    expect(discardTileIds).toContain(allowedDiscard);
    for (const tileId of forbiddenAlternateTiles) {
      expect(discardTileIds).not.toContain(tileId);
    }
    for (const discardAction of legal) {
      expect(discardAction.kind).toBe(GameActionKind.Discard);
      expect(discardAction.source).toBe(DiscardSource.Tedashi);
    }
  });
});

function removeTilesFromHand(concealedTileIds: TileId[], tileIds: readonly TileId[]): void {
  for (const tileId of tileIds) {
    const index = concealedTileIds.indexOf(tileId);
    if (index < 0) {
      throw new Error(`expected ${tileId} in hand`);
    }
    concealedTileIds.splice(index, 1);
  }
}
