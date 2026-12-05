/** Top-level scoring: winning-hand value and ryuukyoku payments. */

import { akaCount, doraHanFor, scoringTileCounts, scoringTileFor } from './hand.js';
import { defaultChiitoitsuMode } from './chiitoitsu.js';
import { decompose, isChiitoitsu, kokushiInfo } from './decompose.js';
import { collectAllConditionalYakuLines, collectYakuLines } from './yaku-scoring-policy.js';
import { buildTilesOnlyYakuContext, concealedScoringTiles } from './yaku/context.js';
import { chiitoitsuHandCheckers } from './standard-riichi-yaku-checkers.js';
import { detectYaku } from './yaku.js';
import { calcFu, isDealerSeatWind } from './fu.js';
import { limitBase, scoreString } from './score.js';
import { MeldKind } from '@paifu/game-protocol';
import { SetKind } from './set-kind.js';
import { WaitType } from './wait-type.js';
import type { FullSet, WinContext, ScoreResult, YakuLine } from './types.js';
import { Yaku } from '@paifu/game-protocol';
import type { TileCatalog } from '../tile-catalog.js';
import type { TileId } from '../tile-definition.js';
import {
  canSequenceAnchor,
  type ScoringTile,
  sequenceContainsTile,
  sequenceTilesFromAnchor,
  suitedRankOf,
} from './scoring-tile.js';

export { agariDeltas, ryuukyokuDeltas, limitBase } from './score.js';
export * from './types.js';
export { isTenpai, waits } from './decompose.js';
export { ScoringTile, type ScoringTileCounts, scoringTileCounts, scoringTileFor } from './hand.js';

function meldToSet(catalog: TileCatalog, meld: { type: MeldKind; tiles: TileId[] }): FullSet {
  const lowestTile = meld.tiles.slice().sort((left, right) => catalog.compare(left, right))[0]!;
  const anchor = scoringTileFor(catalog, lowestTile);
  if (meld.type === MeldKind.Chi) return { kind: SetKind.Sequence, anchor, open: true };
  if (meld.type === MeldKind.Ankan)
    return { kind: SetKind.Kan, anchor, open: false, kanClosed: true };
  if (meld.type === MeldKind.Daiminkan || meld.type === MeldKind.Kakan)
    return { kind: SetKind.Kan, anchor, open: true };
  return { kind: SetKind.Triplet, anchor, open: true };
}

export function scoreWin(winContext: WinContext): ScoreResult {
  const catalog = winContext.tileCatalog;
  const concealedTiles = [...winContext.concealed, winContext.winningTile];
  const meldTiles = winContext.melds.flatMap((meld) => meld.tiles);
  const allScoringTiles = [...concealedTiles, ...meldTiles].map((tileId) =>
    scoringTileFor(catalog, tileId),
  );
  const concealedCounts = scoringTileCounts(catalog, concealedTiles);
  const meldCount = winContext.melds.length;
  const menzen = winContext.melds.every((meld) => meld.type === MeldKind.Ankan);
  const dealer = isDealerSeatWind(winContext.seatWind);
  const winningScoringTile = scoringTileFor(catalog, winContext.winningTile);

  const dora =
    doraHanFor(catalog, winContext.doraScheme, winContext.doraIndicators, allScoringTiles) +
    akaCount(catalog, concealedTiles) +
    akaCount(catalog, meldTiles) +
    (winContext.riichi
      ? doraHanFor(catalog, winContext.doraScheme, winContext.uraIndicators, allScoringTiles)
      : 0);
  const doraLines = (doraCount: number): YakuLine[] =>
    doraCount > 0 ? [{ yaku: Yaku.Dora, han: doraCount }] : [];

  const meldSets = winContext.melds.map((meld) => meldToSet(catalog, meld));

  if (meldCount === 0) {
    const scoring = winContext.yakuScoring;
    const kok = kokushiInfo(concealedCounts);
    if (kok.ok) {
      const tileContext = buildTilesOnlyYakuContext(
        winContext,
        menzen,
        concealedScoringTiles(catalog, winContext.concealed, winContext.winningTile),
      );
      const line = {
        yaku: Yaku.ThirteenOrphans,
        han: scoring.hanFor(Yaku.ThirteenOrphans, tileContext),
      };
      return finalizeYakuman([line], 1);
    }
    const chiitoitsuMode = winContext.rules.chiitoitsuMode ?? defaultChiitoitsuMode();
    if (isChiitoitsu(concealedCounts, chiitoitsuMode)) {
      const tileContext = buildTilesOnlyYakuContext(
        winContext,
        menzen,
        concealedScoringTiles(catalog, winContext.concealed, winContext.winningTile),
      );
      const shapeLines = collectYakuLines(scoring, tileContext, chiitoitsuHandCheckers);
      const situationalLines = collectAllConditionalYakuLines(scoring, tileContext, winContext);
      return finalizeStandard([...situationalLines, ...shapeLines], 25, dora, doraLines(dora));
    }
  }

  let best: ScoreResult | null = null;
  const decomps = decompose(concealedCounts, 4 - meldCount);
  for (const decomposition of decomps) {
    for (const place of placements(
      decomposition.sets.map((set) => ({
        kind: set.kind,
        anchor: set.anchor,
        open: false,
      })),
      decomposition.pair,
      winningScoringTile,
      winContext.isTsumo,
    )) {
      const full: FullSet[] = [...place.sets, ...meldSets];
      const parsed = {
        sets: full,
        pair: decomposition.pair,
        waitType: place.wait,
        winningTile: winningScoringTile,
      };
      const { lines, yakuman } = detectYaku(parsed, winContext, menzen, winContext.yakuScoring);
      let res: ScoreResult;
      if (yakuman > 0) res = finalizeYakuman(lines, yakuman);
      else {
        const baseHan = lines.reduce((sum, line) => sum + line.han, 0);
        if (baseHan === 0) continue;
        const fu = calcFu(full, decomposition.pair, place.wait, winContext, menzen);
        res = finalizeStandard(lines, fu, dora, doraLines(dora));
      }
      if (!best || res.base > best.base || (res.base === best.base && res.han > best.han)) {
        best = res;
      }
    }
  }
  return (
    best ?? {
      valid: false,
      yaku: [],
      yakuman: 0,
      han: 0,
      fu: 0,
      base: 0,
      limitName: null,
      text: 'no yaku',
    }
  );

  function finalizeYakuman(lines: YakuLine[], yakuman: number): ScoreResult {
    const { base, name } = limitBase(0, 0, yakuman, winContext.rules);
    const text = scoreString(base, 0, 0, name ?? 'Yakuman', dealer, winContext.isTsumo);
    return { valid: true, yaku: lines, yakuman, han: 0, fu: 0, base, limitName: name, text };
  }
  function finalizeStandard(
    lines: YakuLine[],
    fu: number,
    doraN: number,
    dLines: YakuLine[],
  ): ScoreResult {
    const han = lines.reduce((sum, line) => sum + line.han, 0) + doraN;
    const { base, name } = limitBase(han, fu, 0, winContext.rules);
    const text = scoreString(base, fu, han, name, dealer, winContext.isTsumo);
    return {
      valid: true,
      yaku: [...lines, ...dLines],
      yakuman: 0,
      han,
      fu,
      base,
      limitName: name,
      text,
    };
  }
}

interface Placement {
  sets: FullSet[];
  wait: WaitType;
}

function placements(
  sets: FullSet[],
  pair: ScoringTile,
  winningTile: ScoringTile,
  isTsumo: boolean,
): Placement[] {
  const out: Placement[] = [];
  if (pair === winningTile) out.push({ sets: sets.slice(), wait: WaitType.Tanki });
  sets.forEach((set, setIndex) => {
    if (set.kind === SetKind.Sequence) {
      if (!sequenceContainsTile(set.anchor, winningTile) || !canSequenceAnchor(set.anchor)) {
        return;
      }
      const sequence = sequenceTilesFromAnchor(set.anchor);
      if (!sequence) return;
      let wait: WaitType;
      const middle = sequence[1]!;
      const last = sequence[2]!;
      if (winningTile === middle) wait = WaitType.Kanchan;
      else if (winningTile === set.anchor && suitedRankOf(set.anchor) === 7) {
        wait = WaitType.Penchan;
      } else if (winningTile === last && suitedRankOf(last) === 3) {
        wait = WaitType.Penchan;
      } else wait = WaitType.Ryanmen;
      out.push({ sets: sets.slice(), wait });
    } else if (set.anchor === winningTile) {
      const copy = sets.map((entry, index) =>
        index === setIndex ? { ...entry, open: !isTsumo } : entry,
      );
      out.push({ sets: copy, wait: WaitType.Shanpon });
    }
  });
  if (out.length === 0) out.push({ sets: sets.slice(), wait: WaitType.Tanki });
  return out;
}
