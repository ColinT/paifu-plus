/** Top-level scoring: winning-hand value and ryuukyoku payments. */

import { counts, toIndex, akaCount, doraFromIndicator, canSequence } from './hand.js';
import { decompose, isChiitoitsu, kokushiInfo } from './decompose.js';
import { detectYaku } from './yaku.js';
import { calcFu } from './fu.js';
import { limitBase, scoreString } from './score.js';
import { MeldKind } from '@paifu/game-protocol';
import { SetKind } from './set-kind.js';
import { WaitType } from './wait-type.js';
import type { FullSet, WinContext, ScoreResult, YakuLine } from './types.js';
import { YakuName } from './yaku-names.js';
import type { TileCode as TenhouTile } from '../tiles.js';

export { agariDeltas, ryuukyokuDeltas, limitBase } from './score.js';
export * from './types.js';
export { isTenpai, waits } from './decompose.js';
export { counts, toIndex } from './hand.js';

function meldToSet(meld: { type: MeldKind; tiles: TenhouTile[] }): FullSet {
  const indexes = meld.tiles.map(toIndex).sort((left, right) => left - right);
  const start = indexes[0]!;
  if (meld.type === MeldKind.Chi) return { kind: SetKind.Sequence, start, open: true };
  if (meld.type === MeldKind.Ankan)
    return { kind: SetKind.Kan, start, open: false, kanClosed: true };
  if (meld.type === MeldKind.Daiminkan || meld.type === MeldKind.Kakan)
    return { kind: SetKind.Kan, start, open: true };
  return { kind: SetKind.Triplet, start, open: true };
}

function doraHanFor(indicators: TenhouTile[], allTileIndexes: number[]): number {
  let han = 0;
  for (const indicator of indicators) {
    const doraIndex = doraFromIndicator(indicator);
    han += allTileIndexes.filter((tileIndex) => tileIndex === doraIndex).length;
  }
  return han;
}

export function scoreWin(ctx: WinContext): ScoreResult {
  const concealedTiles = [...ctx.concealed, ctx.winningTile];
  const meldTiles = ctx.melds.flatMap((meld) => meld.tiles);
  const allTileIndexes = [...concealedTiles, ...meldTiles].map(toIndex);
  const concealedCounts = counts(concealedTiles);
  const meldCount = ctx.melds.length;
  const menzen = ctx.melds.every((meld) => meld.type === MeldKind.Ankan);
  const dealer = ctx.seatWind === 27; // dealer's seat wind is East (27)
  const winningTileIndex = toIndex(ctx.winningTile);

  const dora =
    doraHanFor(ctx.doraIndicators, allTileIndexes) +
    akaCount(concealedTiles) +
    akaCount(meldTiles) +
    (ctx.riichi ? doraHanFor(ctx.uraIndicators, allTileIndexes) : 0);
  const doraLines = (doraCount: number): YakuLine[] =>
    doraCount > 0 ? [{ name: YakuName.Dora, han: doraCount }] : [];

  const meldSets = ctx.melds.map(meldToSet);

  // ----- special hands (concealed only) -----
  if (meldCount === 0) {
    const kok = kokushiInfo(concealedCounts);
    if (kok.ok) return finalizeYakuman([{ name: YakuName.ThirteenOrphans, han: 13 }], 1);
    if (isChiitoitsu(concealedCounts)) {
      const base = { lines: [{ name: YakuName.SevenPairs, han: 2 }] as YakuLine[] };
      if (ctx.riichi)
        base.lines.unshift({
          name: ctx.doubleRiichi ? YakuName.DoubleRiichi : YakuName.Riichi,
          han: ctx.doubleRiichi ? 2 : 1,
        });
      if (ctx.ippatsu) base.lines.push({ name: YakuName.Ippatsu, han: 1 });
      if (menzen && ctx.isTsumo) base.lines.push({ name: YakuName.ClosedTsumo, han: 1 });
      const tiles34 = concealedTiles.map(toIndex);
      if (
        tiles34.every((tileIndex) => tileIndex < 27 && tileIndex % 9 !== 0 && tileIndex % 9 !== 8)
      )
        base.lines.push({ name: YakuName.AllSimples, han: 1 });
      const suitset = new Set(
        tiles34.filter((tileIndex) => tileIndex < 27).map((tileIndex) => Math.floor(tileIndex / 9)),
      );
      const hasHonor = tiles34.some((tileIndex) => tileIndex >= 27);
      if (suitset.size === 1)
        base.lines.push({
          name: hasHonor ? YakuName.HalfFlush : YakuName.FullFlush,
          han: hasHonor ? 3 : 6,
        });
      return finalizeStandard(base.lines, 25, dora, doraLines(dora));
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
      ctx.isTsumo,
    )) {
      const full: FullSet[] = [...place.sets, ...meldSets];
      const parsed = {
        sets: full,
        pair: decomposition.pair,
        waitType: place.wait,
        winningTile: winningTileIndex,
      };
      const { lines, yakuman } = detectYaku(parsed, ctx, menzen);
      let res: ScoreResult;
      if (yakuman > 0) res = finalizeYakuman(lines, yakuman);
      else {
        const baseHan = lines.reduce((sum, line) => sum + line.han, 0);
        if (baseHan === 0) continue; // no yaku
        const fu = calcFu(full, decomposition.pair, place.wait, ctx, menzen);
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
    const { base, name } = limitBase(0, 0, yakuman, ctx.rules);
    const text = scoreString(base, 0, 0, name ?? 'Yakuman', dealer, ctx.isTsumo);
    return { valid: true, yaku: lines, yakuman, han: 0, fu: 0, base, limitName: name, text };
  }
  function finalizeStandard(
    lines: YakuLine[],
    fu: number,
    doraN: number,
    dLines: YakuLine[],
  ): ScoreResult {
    const han = lines.reduce((sum, line) => sum + line.han, 0) + doraN;
    const { base, name } = limitBase(han, fu, 0, ctx.rules);
    const text = scoreString(base, fu, han, name, dealer, ctx.isTsumo);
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
