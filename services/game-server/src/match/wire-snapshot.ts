import type { MatchSnapshotWire } from '@paifu/game-protocol';
import type { MatchSnapshot } from '@paifu/riichi-core';
import { toGameActionWire } from './wire-action.js';

export function toMatchSnapshotWire(snapshot: MatchSnapshot): MatchSnapshotWire {
  return {
    rulesetId: snapshot.rulesetId,
    revision: snapshot.revision,
    gamePhase: snapshot.gamePhase,
    exhaustiveDrawDeclarationMode: snapshot.exhaustiveDrawDeclarationMode,
    seats: snapshot.seats,
    kyoku: snapshot.kyoku,
    selfSeat: snapshot.selfSeat,
    concealed: snapshot.concealed,
    legalActions: snapshot.legalActions.map(toGameActionWire),
  };
}
