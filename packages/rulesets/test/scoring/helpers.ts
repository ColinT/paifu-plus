import { KyokuTurnPhase, MeldKind } from '@paifu/game-protocol';
import { ladderRuleset } from '../../src/rulesets/ladder.js';
import {
  defaultChiitoitsuMode,
  type KyokuState,
  type SeatIndex,
  type TileId,
} from '@paifu/riichi-core';
import { Honor, honorIdentity, Suit, standardSuitedId } from '@paifu/riichi-core';

const catalog = ladderRuleset.tileset.catalog;

export const ladder = ladderRuleset;

export function suitedId(suit: Suit, rank: number, red = false): TileId {
  return catalog.definition(standardSuitedId(suit, rank, red)).id;
}

export function honorTileId(honor: Honor): TileId {
  return catalog.definition(honorIdentity(honor)).id;
}

type MeldInput = { type: MeldKind; tiles: TileId[] };

export interface AgariFixtureOptions {
  readonly winner?: SeatIndex;
  readonly dealerSeat?: SeatIndex;
  readonly round?: number;
  concealed: TileId[];
  melds?: MeldInput[];
  winningTile: TileId;
  isTsumo: boolean;
  riichi?: boolean;
  lastDiscardSeat?: SeatIndex;
}

function emptyPlayer(seat: SeatIndex, discards: KyokuState['players'][0]['discards'] = []) {
  return {
    seat,
    playerId: `p${seat}`,
    displayName: `P${seat}`,
    score: 25_000,
    concealed: [] as TileId[],
    melds: [],
    discards,
    lastDrawnTile: null,
    riichi: false,
    openRiichi: false,
    riichiDeclaredThisTurn: false,
    ippatsu: false,
    menzen: true,
  };
}

export function kyokuForAgari(options: AgariFixtureOptions): KyokuState {
  const winner = options.winner ?? 1;
  const dealerSeat = options.dealerSeat ?? 0;
  const melds = options.melds ?? [];
  const nonDoubleRiichiDiscard = { tile: suitedId(Suit.Man, 1), tsumogiri: false };
  const players = [0, 1, 2, 3].map((seat) => {
    const index = seat as SeatIndex;
    const base = index === 0 ? emptyPlayer(index, [nonDoubleRiichiDiscard]) : emptyPlayer(index);
    if (index !== winner) return base;
    return {
      ...base,
      concealed: [...options.concealed],
      melds: melds.map((meld) =>
        meld.type === MeldKind.Ankan
          ? { kind: MeldKind.Ankan, tiles: [...meld.tiles] }
          : {
              kind: meld.type,
              tiles: [...meld.tiles],
              fromSeat: 0 as SeatIndex,
              calledTile: meld.tiles[0]!,
            },
      ),
      riichi: options.riichi ?? false,
      menzen: melds.length === 0 || melds.every((meld) => meld.type === MeldKind.Ankan),
    };
  }) as KyokuState['players'];

  const lastDiscard =
    options.isTsumo || options.lastDiscardSeat === undefined
      ? null
      : { tile: options.winningTile, seat: options.lastDiscardSeat };

  return {
    tileCatalog: catalog,
    chiitoitsuMode: defaultChiitoitsuMode(),
    round: options.round ?? 0,
    honba: 0,
    riichiSticks: 0,
    dealerSeat,
    players,
    wall: [suitedId(Suit.Man, 2)],
    deadWall: [],
    doraIndicators: [],
    uraIndicators: [],
    turnSeat: null,
    phase: KyokuTurnPhase.Discard,
    lastDiscard,
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    handEnd: null,
    exhaustiveDraw: null,
  };
}

export function scoreLadderAgari(options: AgariFixtureOptions) {
  const winner = options.winner ?? 1;
  const state = kyokuForAgari(options);
  return ladder.winScoring.scoreWin({
    state,
    winner,
    isTsumo: options.isTsumo,
    winningTile: options.winningTile,
  });
}
