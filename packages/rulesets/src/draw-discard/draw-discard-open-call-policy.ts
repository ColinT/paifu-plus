import { GameActionKind } from '@paifu/game-protocol';
import { OpenCallTilePlacementMode, type MatchOpenCallPolicy } from '@paifu/riichi-core';

/** Standard open-call priority for ladder yonma: daiminkan, then pon, then chi (ron inserted later). */
export const LADDER_YONMA_OPEN_CALL_POLICY: MatchOpenCallPolicy = {
  callKindPriorityHighestFirst: [GameActionKind.Daiminkan, GameActionKind.Pon, GameActionKind.Chi],
  tilePlacementMode: OpenCallTilePlacementMode.SeatRelationRotated,
};
