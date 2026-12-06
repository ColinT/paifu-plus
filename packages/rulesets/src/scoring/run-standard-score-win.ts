import { MeldKind, Yaku } from '@paifu/game-protocol';
import {
  concealedScoringTiles,
  decompose,
  detectYaku,
  detectYakuFromContext,
  buildTilesOnlyYakuContext,
  defaultChiitoitsuMode,
  isChiitoitsu,
  isDealerSeatWind,
  kokushiInfo,
  scoringTileCounts,
  scoringTileFor,
  SetKind,
  WaitType,
  type AgariHandView,
  type AgariScoreRequest,
  type FullSet,
  type RiichiRuleset,
  type AgariComposition,
  type ScoringShapePolicy,
  type ScoringTile,
  type WinScoringPolicy,
  type YakuLine,
} from '@paifu/riichi-core';
import { ladderDoraBonusHan } from '../ladder/ladder-dora-scoring.js';
import { buildAgariHandView } from './build-agari-hand-view.js';

function meldToSet(
  catalog: AgariHandView['tileCatalog'],
  meld: { type: MeldKind; tiles: import('@paifu/riichi-core').TileId[] },
): FullSet {
  const lowestTile = meld.tiles.slice().sort((left, right) => catalog.compare(left, right))[0]!;
  const anchor = scoringTileFor(catalog, lowestTile);
  if (meld.type === MeldKind.Chi) return { kind: SetKind.Sequence, anchor, open: true };
  if (meld.type === MeldKind.Ankan)
    return { kind: SetKind.Kan, anchor, open: false, kanClosed: true };
  if (meld.type === MeldKind.Daiminkan || meld.type === MeldKind.Kakan)
    return { kind: SetKind.Kan, anchor, open: true };
  return { kind: SetKind.Triplet, anchor, open: true };
}

interface Placement {
  sets: FullSet[];
  wait: WaitType;
}

function placements(
  shape: ScoringShapePolicy,
  sets: FullSet[],
  pair: ScoringTile,
  winningTile: ScoringTile,
  isTsumo: boolean,
): Placement[] {
  const out: Placement[] = [];
  if (pair === winningTile) out.push({ sets: sets.slice(), wait: WaitType.Tanki });
  sets.forEach((set, setIndex) => {
    if (set.kind === SetKind.Sequence) {
      if (
        !shape.sequenceContainsTile(set.anchor, winningTile) ||
        !shape.canSequenceAnchor(set.anchor)
      ) {
        return;
      }
      const sequence = shape.sequenceFromAnchor(set.anchor);
      if (!sequence) return;
      const wait = shape.classifySequenceWait(set.anchor, winningTile, sequence);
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

export function runStandardScoreWin(
  request: AgariScoreRequest,
  policies: Pick<RiichiRuleset, 'scoringShape' | 'yakuScoring' | 'fuScoring'>,
  winScoring: Pick<WinScoringPolicy, 'limitBase' | 'formatScoreText'>,
): AgariComposition {
  const hand = buildAgariHandView(request);
  const shape = policies.scoringShape;
  const yakuScoring = policies.yakuScoring;
  const fuScoring = policies.fuScoring;
  const catalog = hand.tileCatalog;
  const concealedTiles = [...hand.concealed, hand.winningTile];
  const meldTiles = hand.melds.flatMap((meld) => meld.tiles);
  const allScoringTiles = [...concealedTiles, ...meldTiles].map((tileId) =>
    scoringTileFor(catalog, tileId),
  );
  const concealedCounts = scoringTileCounts(catalog, concealedTiles);
  const meldCount = hand.melds.length;
  const menzen = hand.melds.every((meld) => meld.type === MeldKind.Ankan);
  const dealer = isDealerSeatWind(hand.seatWind);
  const winningScoringTile = scoringTileFor(catalog, hand.winningTile);

  const dora = ladderDoraBonusHan(hand, concealedTiles, meldTiles, allScoringTiles);
  const doraLines = (doraCount: number): YakuLine[] =>
    doraCount > 0 ? [{ yaku: Yaku.Dora, han: doraCount }] : [];

  const meldSets = hand.melds.map((meld) => meldToSet(catalog, meld));

  if (meldCount === 0) {
    const kok = kokushiInfo(concealedCounts);
    if (kok.ok) {
      const tileContext = buildTilesOnlyYakuContext(
        hand,
        menzen,
        concealedScoringTiles(catalog, hand.concealed, hand.winningTile),
        shape,
      );
      const line = {
        yaku: Yaku.ThirteenOrphans,
        han: yakuScoring.hanFor(Yaku.ThirteenOrphans, tileContext),
      };
      return finalizeYakuman([line], 1);
    }
    const chiitoitsuMode = hand.kyoku.chiitoitsuMode ?? defaultChiitoitsuMode();
    if (isChiitoitsu(concealedCounts, chiitoitsuMode)) {
      const tileContext = buildTilesOnlyYakuContext(
        hand,
        menzen,
        concealedScoringTiles(catalog, hand.concealed, hand.winningTile),
        shape,
      );
      const { lines } = detectYakuFromContext(tileContext, hand, yakuScoring, shape, {
        standardDetectors: yakuScoring.chiitoitsuDetectors,
      });
      return finalizeStandard(
        lines,
        fuScoring.fuForChiitoitsu({ hand, menzen }),
        dora,
        doraLines(dora),
      );
    }
  }

  let best: AgariComposition | null = null;
  const decomps = decompose(concealedCounts, 4 - meldCount, shape);
  for (const decomposition of decomps) {
    for (const place of placements(
      shape,
      decomposition.sets.map((set) => ({
        kind: set.kind,
        anchor: set.anchor,
        open: false,
      })),
      decomposition.pair,
      winningScoringTile,
      hand.isTsumo,
    )) {
      const full: FullSet[] = [...place.sets, ...meldSets];
      const parsed = {
        sets: full,
        pair: decomposition.pair,
        waitType: place.wait,
        winningTile: winningScoringTile,
      };
      const { lines, yakuman } = detectYaku(parsed, hand, menzen, yakuScoring, shape);
      let res: AgariComposition;
      if (yakuman > 0) res = finalizeYakuman(lines, yakuman);
      else {
        const baseHan = lines.reduce((sum, line) => sum + line.han, 0);
        if (baseHan === 0) continue;
        const fu = fuScoring.fuForStandardHand({
          sets: full,
          pair: decomposition.pair,
          wait: place.wait,
          hand,
          menzen,
        });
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
      limitKind: null,
      text: 'no yaku',
    }
  );

  function finalizeYakuman(lines: YakuLine[], yakuman: number): AgariComposition {
    const { base, kind } = winScoring.limitBase(0, 0, yakuman);
    const text = winScoring.formatScoreText(base, 0, 0, kind, yakuman, dealer, hand.isTsumo);
    return { valid: true, yaku: lines, yakuman, han: 0, fu: 0, base, limitKind: kind, text };
  }
  function finalizeStandard(
    lines: YakuLine[],
    fu: number,
    doraN: number,
    dLines: YakuLine[],
  ): AgariComposition {
    const han = lines.reduce((sum, line) => sum + line.han, 0) + doraN;
    const { base, kind } = winScoring.limitBase(han, fu, 0);
    const text = winScoring.formatScoreText(base, fu, han, kind, 0, dealer, hand.isTsumo);
    return {
      valid: true,
      yaku: [...lines, ...dLines],
      yakuman: 0,
      han,
      fu,
      base,
      limitKind: kind,
      text,
    };
  }
}
