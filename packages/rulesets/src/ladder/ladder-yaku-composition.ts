import { Yaku } from '@paifu/game-protocol';
import type {
  YakuCheckContext,
  YakuDetectorId,
  YakuLine,
  YakuScoringPolicy,
} from '@paifu/riichi-core';
import { LadderDetectorId } from './ladder-yaku-detector-ids.js';
import {
  ladderConditionalDetectors,
  ladderStandardDetectors,
  ladderYakumanDetectors,
  windsAreDoubleYakuhai,
} from './ladder-yaku-detectors.js';

function yakuForDetectorId(id: YakuDetectorId): Yaku | null {
  const detector = [
    ...ladderStandardDetectors,
    ...ladderYakumanDetectors,
    ...ladderConditionalDetectors,
  ].find((entry) => entry.id === id);
  return detector?.yaku ?? null;
}

function pushLine(
  scoring: YakuScoringPolicy,
  ctx: YakuCheckContext,
  id: YakuDetectorId,
  lines: YakuLine[],
): void {
  const yaku = yakuForDetectorId(id);
  if (yaku === null) return;
  lines.push({ yaku, han: scoring.hanFor(yaku, ctx) });
}

const TERMINAL_FLAVOR_IDS = [
  LadderDetectorId.Honroutou,
  LadderDetectorId.Junchan,
  LadderDetectorId.Chanta,
] as const;

const YAKUHAI_DRAGON_IDS = [
  LadderDetectorId.YakuhaiHaku,
  LadderDetectorId.YakuhaiHatsu,
  LadderDetectorId.YakuhaiChun,
] as const;

export function ladderComposeConditionalLines(
  scoring: YakuScoringPolicy,
  conditionalMatched: readonly YakuDetectorId[],
  ctx: YakuCheckContext,
): YakuLine[] {
  const set = new Set(conditionalMatched);
  const lines: YakuLine[] = [];

  if (set.has(LadderDetectorId.ConditionalDoubleRiichi)) {
    pushLine(scoring, ctx, LadderDetectorId.ConditionalDoubleRiichi, lines);
  } else if (set.has(LadderDetectorId.ConditionalRiichi)) {
    pushLine(scoring, ctx, LadderDetectorId.ConditionalRiichi, lines);
  }
  if (set.has(LadderDetectorId.ConditionalOpenRiichi)) {
    pushLine(scoring, ctx, LadderDetectorId.ConditionalOpenRiichi, lines);
  }
  const situational = [
    LadderDetectorId.ConditionalIppatsu,
    LadderDetectorId.ConditionalClosedTsumo,
    LadderDetectorId.ConditionalHaitei,
    LadderDetectorId.ConditionalHoutei,
    LadderDetectorId.ConditionalRinshan,
    LadderDetectorId.ConditionalChankan,
  ] as const;
  for (const id of situational) {
    if (set.has(id)) pushLine(scoring, ctx, id, lines);
  }
  return lines;
}

export function ladderComposeStandardLines(
  scoring: YakuScoringPolicy,
  matched: readonly YakuDetectorId[],
  ctx: YakuCheckContext,
): YakuLine[] {
  const remaining = new Set(matched);
  const lines: YakuLine[] = [];

  if (remaining.has(LadderDetectorId.LittleThreeDragons)) {
    pushLine(scoring, ctx, LadderDetectorId.LittleThreeDragons, lines);
    for (const id of YAKUHAI_DRAGON_IDS) remaining.delete(id);
  }

  for (const id of TERMINAL_FLAVOR_IDS) {
    if (!remaining.has(id)) continue;
    pushLine(scoring, ctx, id, lines);
    for (const other of TERMINAL_FLAVOR_IDS) {
      if (other !== id) remaining.delete(other);
    }
    break;
  }

  if (remaining.has(LadderDetectorId.Ryanpeikou)) {
    pushLine(scoring, ctx, LadderDetectorId.Ryanpeikou, lines);
    remaining.delete(LadderDetectorId.Iipeikou);
  } else if (remaining.has(LadderDetectorId.Iipeikou)) {
    pushLine(scoring, ctx, LadderDetectorId.Iipeikou, lines);
  }
  remaining.delete(LadderDetectorId.Ryanpeikou);
  remaining.delete(LadderDetectorId.Iipeikou);

  const seatWind = remaining.has(LadderDetectorId.YakuhaiSeatWind);
  const roundWind = remaining.has(LadderDetectorId.YakuhaiRoundWind);
  if (seatWind && roundWind && windsAreDoubleYakuhai(ctx.hand)) {
    pushLine(scoring, ctx, LadderDetectorId.YakuhaiSeatWind, lines);
    pushLine(scoring, ctx, LadderDetectorId.YakuhaiRoundWind, lines);
    remaining.delete(LadderDetectorId.YakuhaiSeatWind);
    remaining.delete(LadderDetectorId.YakuhaiRoundWind);
  }

  for (const id of remaining) {
    pushLine(scoring, ctx, id, lines);
  }

  return lines;
}

export function ladderComposeYakuman(
  scoring: YakuScoringPolicy,
  matched: readonly YakuDetectorId[],
  ctx: YakuCheckContext,
  conditionalMatched: readonly YakuDetectorId[],
): { lines: YakuLine[]; yakumanCount: number } {
  const lines: YakuLine[] = [];
  const all = [...matched, ...conditionalMatched];
  const yakumanCount = Math.max(1, all.length);

  for (const id of matched) {
    pushLine(scoring, ctx, id, lines);
  }
  if (conditionalMatched.includes(LadderDetectorId.ConditionalOpenRiichiDealIn)) {
    pushLine(scoring, ctx, LadderDetectorId.ConditionalOpenRiichiDealIn, lines);
  }

  return { lines, yakumanCount };
}
