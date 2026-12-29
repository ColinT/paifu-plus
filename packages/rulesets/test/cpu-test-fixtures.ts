import {
  KyokuTurnPhase,
  MeldKind,
  MeldedTileOrigin,
  PlayerRiichiDeclaration,
} from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import {
  createKyokuPlayers,
  createWall,
  OriginalSeat,
  sortHand,
  type KyokuState,
} from '@paifu/riichi-core';
import { kyokuGameRuleset } from '../src/riichi/kyoku-ruleset.js';
import { ladderYonmaTileset } from '../src/riichi/yonma-ladder-catalog.js';

export function buildTsumoReadyState(): KyokuState {
  const catalog = ladderYonmaTileset().catalog;
  const eastOpenPon = [
    {
      kind: MeldKind.Pon,
      tiles: [
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorEast },
        { origin: MeldedTileOrigin.FromHand, tileId: TileId.HonorEast },
        {
          origin: MeldedTileOrigin.FromDiscard,
          tileId: TileId.HonorEast,
          isTsumogiri: false,
          fromOriginalSeat: OriginalSeat.South,
        },
      ],
    },
  ] as const;
  const concealed = sortHand(catalog, [
    TileId.Man2,
    TileId.Man2,
    TileId.Man2,
    TileId.Man5,
    TileId.Man5,
    TileId.Man5,
    TileId.Pin3,
    TileId.Pin3,
    TileId.Pin3,
    TileId.Sou7,
    TileId.Sou7,
  ]);
  const players = createKyokuPlayers((originalSeat) => ({
    originalSeat,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds: originalSeat === OriginalSeat.East ? concealed : [],
    melds: originalSeat === OriginalSeat.East ? [...eastOpenPon] : [],
    discards: [],
    lastDrawnTile: originalSeat === OriginalSeat.East ? TileId.Sou7 : null,
    riichiDeclaration: PlayerRiichiDeclaration.None,
  }));
  return {
    tileCatalog: catalog,
    chiitoitsuMode: kyokuGameRuleset.chiitoitsuMode,
    round: 0,
    honba: 0,
    riichiSticks: 0,
    dealerOriginalSeat: OriginalSeat.East,
    diceRoll: [1, 1],
    players,
    wall: createWall([TileId.Man1], {
      brokenOriginalSeat: OriginalSeat.East,
      stackIndexFromPlayerRight: 0,
    }),
    deadWallTileIds: [],
    rulesetSpecialWallSlots: {},
    doraIndicatorTileIds: [],
    uraIndicatorTileIds: [],
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: OriginalSeat.East,
    latestDiscardOrCall: null,
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    riichiDeclaredThisTurnOriginalSeat: null,
    ippatsuEligibleOriginalSeat: null,
  };
}
