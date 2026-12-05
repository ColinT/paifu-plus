/** Top-level scoring: winning-hand value and ryuukyoku payments. */

import { counts, toIndex, akaCount, doraFromIndicator, canSequence } from './hand.js';
import { defaultChiitoitsuMode } from './chiitoitsu.js';
import { decompose, isChiitoitsu, kokushiInfo } from './decompose.js';
import { collectAllConditionalYakuLines, collectYakuLines } from './yaku-scoring-policy.js';
import { buildTilesOnlyYakuContext, concealedTileIndexes } from './yaku/context.js';
import { chiitoitsuHandCheckers } from './standard-riichi-yaku-checkers.js';
import { detectYaku } from './yaku.js';
import { calcFu } from './fu.js';
import { limitBase, scoreString } from './score.js';
import { MeldKind } from '@paifu/game-protocol';
import { SetKind } from './set-kind.js';
import { WaitType } from './wait-type.js';
import type { FullSet, WinContext, ScoreResult, YakuLine } from './types.js';
import { Yaku } from '@paifu/game-protocol';
import type { TileCatalog } from '../tile-catalog.js';
import type { TileId } from '../tile-definition.js';
import type { DoraSchemeId } from '../dora.js';

export { agariDeltas, ryuukyokuDeltas, limitBase } from './score.js';
export * from './types.js';
export { isTenpai, waits } from './decompose.js';
export { counts, toIndex } from './hand.js';

function meldToSet(catalog: TileCatalog, meld: { type: MeldKind; tiles: TileId[] }): FullSet {
  const indexes = meld.tiles
    .map((tileId) => toIndex(catalog, tileId))
    .sort((left, right) => left - right);
  const start = indexes[0]!;
  if (meld.type === MeldKind.Chi) return { kind: SetKind.Sequence, start, open: true };
  if (meld.type === MeldKind.Ankan)
    return { kind: SetKind.Kan, start, open: false, kanClosed: true };
  if (meld.type === MeldKind.Daiminkan || meld.type === MeldKind.Kakan)
    return { kind: SetKind.Kan, start, open: true };
  return { kind: SetKind.Triplet, start, open: true };
}

function doraHanFor(
  catalog: TileCatalog,
  scheme: DoraSchemeId,
  indicators: TileId[],
  allTileIndexes: number[],
): number {
  let han = 0;
  for (const indicator of indicators) {
    const doraIndex = doraFromIndicator(catalog, indicator, scheme);
    han += allTileIndexes.filter((tileIndex) => tileIndex === doraIndex).length;
  }
  return han;
}

export function scoreWin(winContext: WinContext): ScoreResult {
  const catalog = winContext.tileCatalog;
  const concealedTiles = [...winContext.concealed, winContext.winningTile];
  const meldTiles = winContext.melds.flatMap((meld) => meld.tiles);
  const allTileIndexes = [...concealedTiles, ...meldTiles].map((tileId) =>
    toIndex(catalog, tileId),
  );
  const concealedCounts = counts(catalog, concealedTiles);
  const meldCount = winContext.melds.length;
  const menzen = winContext.melds.every((meld) => meld.type === MeldKind.Ankan);
  const dealer = winContext.seatWind === 27; // dealer's seat wind is East (27)
  const winningTileIndex = toIndex(catalog, winContext.winningTile);

  const dora =
    doraHanFor(catalog, winContext.doraScheme, winContext.doraIndicators, allTileIndexes) +
    akaCount(catalog, concealedTiles) +
    akaCount(catalog, meldTiles) +
    (winContext.riichi
      ? doraHanFor(catalog, winContext.doraScheme, winContext.uraIndicators, allTileIndexes)
      : 0);
  const doraLines = (doraCount: number): YakuLine[] =>
    doraCount > 0 ? [{ yaku: Yaku.Dora, han: doraCount }] : [];

  const meldSets = winContext.melds.map((meld) => meldToSet(catalog, meld));

  // ----- special hands (concealed only) -----
  if (meldCount === 0) {
    const scoring = winContext.yakuScoring;
    const kok = kokushiInfo(concealedCounts);
    if (kok.ok) {
      const tileContext = buildTilesOnlyYakuContext(
        winContext,
        menzen,
        concealedTileIndexes(catalog, winContext.concealed, winContext.winningTile),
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
        concealedTileIndexes(catalog, winContext.concealed, winContext.winningTile),
      );
      const shapeLines = collectYakuLines(scoring, tileContext, chiitoitsuHandCheckers);
      const situationalLines = collectAllConditionalYakuLines(scoring, tileContext, winContext);
      return finalizeStandard([...situationalLines, ...shapeLines], 25, dora, doraLines(dora));
    }
  }

  // ----- standard decompositions -----
  let best: ScoreResult | null = null;
  const decomps = decompose(concealedCounts, 4 - meldCount);
  for (const decomposition of decomps) {
    for (const place of placements(
      decomposition.sets.map((set) => ({ kind: set.kind, start: set.start, open: false })),
      decomposition.pair,
      winningTileIndex,
      winContext.isTsumo,
    )) {
      const full: FullSet[] = [...place.sets, ...meldSets];
      const parsed = {
        sets: full,
        pair: decomposition.pair,
        waitType: place.wait,
        winningTile: winningTileIndex,
      };
      const { lines, yakuman } = detectYaku(parsed, winContext, menzen, winContext.yakuScoring);
      let res: ScoreResult;
      if (yakuman > 0) res = finalizeYakuman(lines, yakuman);
      else {
        const baseHan = lines.reduce((sum, line) => sum + line.han, 0);
        if (baseHan === 0) continue; // no yaku
        const fu = calcFu(full, decomposition.pair, place.wait, winContext, menzen);
        res = finalizeStandard(lines, fu, dora, doraLines(dora));
      }
      if (!best || res.base > best.base || (res.base === best.base && res.han > best.han))
        best = res;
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

/** Enumerate which concealed set the winning tile completes, and the wait type. */
function placements(
  sets: FullSet[],
  pair: number,
  winningTileIndex: number,
  isTsumo: boolean,
): Placement[] {
  const out: Placement[] = [];
  // tanki: winning tile is the pair
  if (pair === winningTileIndex) out.push({ sets: sets.slice(), wait: WaitType.Tanki });
  sets.forEach((set, setIndex) => {
    if (set.kind === SetKind.Sequence) {
      const inSeq =
        winningTileIndex >= set.start &&
        winningTileIndex <= set.start + 2 &&
        canSequence(set.start);
      if (!inSeq) return;
      let wait: WaitType;
      const rank = (winningTileIndex % 9) + 1;
      if (winningTileIndex === set.start + 1) wait = WaitType.Kanchan;
      else if (winningTileIndex === set.start && rank === 7) wait = WaitType.Penchan;
      else if (winningTileIndex === set.start + 2 && rank === 3) wait = WaitType.Penchan;
      else wait = WaitType.Ryanmen;
      out.push({ sets: sets.slice(), wait });
    } else if (set.start === winningTileIndex) {
      // shanpon: winning tile completes this triplet; ron marks meld open
      const copy = sets.map((entry, index) =>
        index === setIndex ? { ...entry, open: !isTsumo } : entry,
      );
      out.push({ sets: copy, wait: WaitType.Shanpon });
    }
  });
  if (out.length === 0) out.push({ sets: sets.slice(), wait: WaitType.Tanki }); // fallback
  return out;
}
