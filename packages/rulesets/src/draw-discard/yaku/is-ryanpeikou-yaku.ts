import { getSequencesInterpretations } from '../agari/get-sequences-interpretations.js';
import { getPairs } from '../agari/get-pairs.js';
import { getAgariHandTilesForPlayer } from '../agari/get-agari-hand-tiles-for-player.js';
import { AgariInterpretationKind } from '../agari/agari-interpretation-kind.js';
import type { AgariInterpretation } from '../agari/agari-interpretation.js';
import type { DrawDiscardRuleset } from '../draw-discard-ruleset.js';
import { HandTileExposure, type HandTile } from '../agari/hand-tile.js';
import type { AgariYakuContext } from './agari-yaku-context.js';

export function isRyanpeikouYakuForHandTiles(
  handTiles: readonly HandTile[],
  ruleset: DrawDiscardRuleset,
): boolean {
  const isMenzen = handTiles.every((handTile) => handTile.exposure !== HandTileExposure.Open);
  const isSevenPairs = getPairs(handTiles).length === 7;
  const sequenceInterpretations = getSequencesInterpretations(
    handTiles,
    ruleset.chiSequences,
    ruleset,
  );
  const isFourSequences = sequenceInterpretations.some(
    (interpretation) => interpretation.length === 4,
  );
  return isMenzen && isSevenPairs && isFourSequences;
}

export function isRyanpeikouYaku(
  interpretation: AgariInterpretation,
  ruleset: DrawDiscardRuleset,
  context: AgariYakuContext,
): boolean {
  if (interpretation.kind !== AgariInterpretationKind.Standard) {
    return false;
  }
  const handTiles = getAgariHandTilesForPlayer(
    context.player.concealedTileIds,
    context.extraWinningTileId,
    context.isTsumo,
    context.winningTileId,
    context.player.melds,
  );
  return isRyanpeikouYakuForHandTiles(handTiles, ruleset);
}
