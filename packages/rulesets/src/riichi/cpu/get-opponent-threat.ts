import { MeldKind, MeldedTileOrigin } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { AGARI_CANONICAL_TILE_IDS_IN_ORDER } from '../agari/agari-canonical-tile-id.js';
import { CpuOpponentThreatLevel } from './cpu-opponent-threat-level.js';
import type { CpuOpponentObservation, CpuSeatObservation } from './cpu-seat-observation.js';

const MAN_CANONICAL_TILE_IDS = AGARI_CANONICAL_TILE_IDS_IN_ORDER.slice(0, 9);
const PIN_CANONICAL_TILE_IDS = AGARI_CANONICAL_TILE_IDS_IN_ORDER.slice(9, 18);
const SOU_CANONICAL_TILE_IDS = AGARI_CANONICAL_TILE_IDS_IN_ORDER.slice(18, 27);
const HONOR_CANONICAL_TILE_IDS = AGARI_CANONICAL_TILE_IDS_IN_ORDER.slice(27);

const SANGEN_TILE_IDS: readonly TileId[] = [TileId.HonorHaku, TileId.HonorHatsu, TileId.HonorChun];

function isSangenTileId(tileId: TileId): boolean {
  return SANGEN_TILE_IDS.includes(tileId);
}

function getSuitPresenceForOpponent(
  opponent: CpuOpponentObservation,
  ruleset: MatchRuleset,
): {
  readonly isManSuitPresent: boolean;
  readonly isPinSuitPresent: boolean;
  readonly isSouSuitPresent: boolean;
} {
  const manSet = new Set(MAN_CANONICAL_TILE_IDS);
  const pinSet = new Set(PIN_CANONICAL_TILE_IDS);
  const souSet = new Set(SOU_CANONICAL_TILE_IDS);
  let isManSuitPresent = false;
  let isPinSuitPresent = false;
  let isSouSuitPresent = false;

  function markTile(tileId: TileId): void {
    const canonical = ruleset.getAgariCanonicalTileId(tileId);
    if (manSet.has(canonical)) {
      isManSuitPresent = true;
    }
    if (pinSet.has(canonical)) {
      isPinSuitPresent = true;
    }
    if (souSet.has(canonical)) {
      isSouSuitPresent = true;
    }
  }

  for (const discard of opponent.discards) {
    markTile(discard.tileId);
  }
  for (const meld of opponent.melds) {
    for (const meldedTile of meld.tiles) {
      markTile(meldedTile.tileId);
    }
  }
  return { isManSuitPresent, isPinSuitPresent, isSouSuitPresent };
}

export function getOpponentThreatLevel(
  opponent: CpuOpponentObservation,
  observation: CpuSeatObservation,
  ruleset: MatchRuleset,
): CpuOpponentThreatLevel {
  if (opponent.isInRiichi) {
    return CpuOpponentThreatLevel.High;
  }

  for (const meld of opponent.melds) {
    if (
      meld.kind !== MeldKind.Pon &&
      meld.kind !== MeldKind.Daiminkan &&
      meld.kind !== MeldKind.Kakan
    ) {
      continue;
    }
    for (const meldedTile of meld.tiles) {
      const canonical = ruleset.getAgariCanonicalTileId(meldedTile.tileId);
      if (isSangenTileId(canonical)) {
        return CpuOpponentThreatLevel.High;
      }
    }
  }

  const honorCanonicalSet = new Set(HONOR_CANONICAL_TILE_IDS);
  let honorDiscardCount = 0;
  for (const discard of opponent.discards) {
    const canonical = ruleset.getAgariCanonicalTileId(discard.tileId);
    if (honorCanonicalSet.has(canonical)) {
      honorDiscardCount += 1;
    }
  }
  if (honorDiscardCount >= 8 && opponent.melds.length === 0) {
    return CpuOpponentThreatLevel.Yakuman;
  }

  const suitPresence = getSuitPresenceForOpponent(opponent, ruleset);
  const absentSuits = [
    suitPresence.isManSuitPresent,
    suitPresence.isPinSuitPresent,
    suitPresence.isSouSuitPresent,
  ].filter((present) => !present).length;
  if (absentSuits >= 2) {
    return CpuOpponentThreatLevel.High;
  }
  if (absentSuits === 1) {
    return CpuOpponentThreatLevel.Medium;
  }

  if (observation.liveWallTileCount <= 18 && opponent.discards.length >= 10) {
    return CpuOpponentThreatLevel.Medium;
  }

  return CpuOpponentThreatLevel.Low;
}

export function getTablePressureLevel(
  observation: CpuSeatObservation,
  ruleset: MatchRuleset,
): number {
  let pressure = 0;
  for (const opponent of observation.opponents) {
    const threat = getOpponentThreatLevel(opponent, observation, ruleset);
    switch (threat) {
      case CpuOpponentThreatLevel.Low:
        pressure += 5;
        break;
      case CpuOpponentThreatLevel.Medium:
        pressure += 25;
        break;
      case CpuOpponentThreatLevel.High:
        pressure += 45;
        break;
      case CpuOpponentThreatLevel.Yakuman:
        pressure += 70;
        break;
    }
  }
  if (observation.liveWallTileCount <= 12) {
    pressure += 15;
  }
  return Math.min(100, pressure);
}
